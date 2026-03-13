import Embedding from "../models/embeddingSchema.js";
import Document from "../models/documentSchema.js";
import { cosineSimilarity } from "../utils/vectorUtils.js";
import { generateSingleEmbedding } from "./embeddingService.js";
import aiClassificationService from "./aiClassificationService.js";
import groqClassificationService from "./groqClassificationService.js";

/**
 * ClusteringService
 * Performs unsupervised clustering on document embeddings
 * Enhanced with Groq AI and keyword-based classification
 */
class ClusteringService {
    /**
     * Perform hierarchical clustering on documents
     * Groups similar documents together and generates category names
     * Uses lower threshold for better grouping across languages
     */
    async clusterDocuments(userId, similarityThreshold = 0.35) {
        try {
            console.log(`\n🔬 Starting clustering for user ${userId}`);
            console.log(`Similarity threshold: ${similarityThreshold} (lower = more grouping)`);

            // Get all embeddings for user
            const embeddings = await Embedding.find({ userId }).lean();

            if (embeddings.length === 0) {
                return { success: false, message: "No embeddings found" };
            }

            console.log(`Found ${embeddings.length} documents to cluster`);

            // If only 1-2 documents, create single cluster
            if (embeddings.length <= 2) {
                console.log(`Too few documents, creating single cluster`);
                const cluster = {
                    documents: embeddings,
                    indices: embeddings.map((_, i) => i),
                    centroid: embeddings[0].embedding
                };
                const namedClusters = await this.generateClusterNames([cluster]);
                await this.updateDocumentCategories(userId, namedClusters);
                return {
                    success: true,
                    clusters: namedClusters.map(c => ({
                        name: c.name,
                        count: c.documents.length,
                        documents: c.documents.map(d => d.metadata?.fileName || d.documentId)
                    }))
                };
            }

            // Build similarity matrix
            const clusters = [];
            const assigned = new Set();

            // Sort by creating clusters greedily
            for (let i = 0; i < embeddings.length; i++) {
                if (assigned.has(i)) {continue;}

                const cluster = {
                    documents: [embeddings[i]],
                    indices: [i],
                    centroid: [...embeddings[i].embedding]
                };

                // Find similar documents
                for (let j = i + 1; j < embeddings.length; j++) {
                    if (assigned.has(j)) {continue;}

                    const similarity = cosineSimilarity(
                        cluster.centroid,
                        embeddings[j].embedding
                    );

                    const fileName1 = embeddings[i].metadata?.fileName || embeddings[i].documentId;
                    const fileName2 = embeddings[j].metadata?.fileName || embeddings[j].documentId;
                    console.log(`   Similarity: ${fileName1} <-> ${fileName2}: ${(similarity * 100).toFixed(1)}%`);

                    if (similarity >= similarityThreshold) {
                        cluster.documents.push(embeddings[j]);
                        cluster.indices.push(j);
                        assigned.add(j);

                        // Update centroid (average of all embeddings in cluster)
                        this.updateCentroid(cluster);
                    }
                }

                assigned.add(i);
                clusters.push(cluster);
            }

            console.log(`\n📊 Created ${clusters.length} clusters:`);
            clusters.forEach((c, i) => {
                console.log(`  Cluster ${i + 1}: ${c.documents.length} documents`);
            });

            // Generate names for clusters
            console.log(`\n🏷️  Generating names for clusters...`);
            const namedClusters = await this.generateClusterNames(clusters);

            // Update documents with cluster assignments
            console.log(`\n💾 Updating documents in database...`);
            await this.updateDocumentCategories(userId, namedClusters);

            console.log(`\n✅ Clustering complete!`);
            return {
                success: true,
                clusters: namedClusters.map(c => ({
                    name: c.name,
                    count: c.documents.length,
                    documents: c.documents.map(d => d.metadata?.fileName || d.documentId)
                }))
            };
        } catch (error) {
            console.error("Clustering error:", error);
            return { success: false, message: error.message };
        }
    }

    /**
     * Update cluster centroid (average of all embeddings)
     */
    updateCentroid(cluster) {
        const dim = cluster.centroid.length;
        const newCentroid = new Array(dim).fill(0);

        for (const doc of cluster.documents) {
            for (let i = 0; i < dim; i++) {
                newCentroid[i] += doc.embedding[i];
            }
        }

        for (let i = 0; i < dim; i++) {
            newCentroid[i] /= cluster.documents.length;
        }

        cluster.centroid = newCentroid;
    }

    /**
     * Generate meaningful names for clusters using AI
     * Enhanced with Groq AI for best results, falls back to keyword-based
     */
    async generateClusterNames(clusters) {
        const namedClusters = [];

        // Try to initialize Groq AI
        const useGroq = groqClassificationService.initialize();

        if (useGroq) {
            console.log('   🚀 Using Groq AI for intelligent classification');
        } else {
            console.log('   📝 Using keyword-based classification (add GROQ_API_KEY for better results)');
        }

        // Try to initialize local AI service as fallback
        let useLocalAI = false;
        try {
            useLocalAI = await aiClassificationService.initialize();
        } catch (error) {
            console.warn('   Local AI initialization failed');
        }

        for (let i = 0; i < clusters.length; i++) {
            const cluster = clusters[i];

            // Collect text samples and metadata from cluster
            const textSamples = [];
            const allKeywords = [];
            let detectedLanguage = 'en';

            for (const doc of cluster.documents) {
                if (doc.textContent && doc.textContent.length > 50) {
                    textSamples.push(doc.textContent.slice(0, 500));

                    // Detect language from metadata
                    if (doc.metadata?.language) {
                        detectedLanguage = doc.metadata.language;
                    }

                    // Extract keywords using AI service
                    if (useLocalAI) {
                        const keywords = aiClassificationService.extractKeywords(
                            doc.textContent,
                            detectedLanguage
                        );
                        allKeywords.push(...keywords);
                    }
                }
            }

            // If no readable content - assign Uncategorized
            if (textSamples.length === 0) {
                namedClusters.push({
                    ...cluster,
                    name: 'Uncategorized',
                    keywords: [],
                    confidence: 0
                });
                console.log(`Cluster ${i + 1}: "Uncategorized" (no readable content)`);
                continue;
            }

            const combinedText = textSamples.join(' ');

            // Extract keywords from combined cluster text
            let clusterKeywords = [];
            if (useLocalAI && allKeywords.length > 0) {
                // Count keyword frequency across all documents in cluster
                const keywordFreq = {};
                allKeywords.forEach(kw => {
                    keywordFreq[kw] = (keywordFreq[kw] || 0) + 1;
                });

                // Get top keywords by frequency
                clusterKeywords = Object.entries(keywordFreq)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([word]) => word);
            } else {
                // Fallback: extract keywords from combined text
                clusterKeywords = aiClassificationService.extractKeywordsBasic(combinedText);
            }

            console.log(`   Cluster ${i + 1} keywords:`, clusterKeywords.slice(0, 5));

            // Try Groq AI first (best results)
            if (useGroq && clusterKeywords.length > 0) {
                try {
                    const groqResult = await groqClassificationService.classifyCluster(
                        cluster.documents,
                        clusterKeywords
                    );

                    if (groqResult && groqResult.category) {
                        namedClusters.push({
                            ...cluster,
                            name: groqResult.category,
                            keywords: clusterKeywords,
                            confidence: groqResult.confidence,
                            method: groqResult.method
                        });
                        console.log(`   ✅ Cluster ${i + 1}: "${groqResult.category}" (Groq AI, ${cluster.documents.length} docs)`);
                        continue;
                    }
                } catch (error) {
                    console.warn(`   Groq failed for cluster ${i + 1}, using fallback:`, error.message);
                }
            }

            // Fallback: Generate category name from keywords
            if (clusterKeywords.length > 0) {
                const categoryName = aiClassificationService.generateCategoryFromKeywords(clusterKeywords, combinedText);

                // Validate category name - should not contain underscores or "file" patterns
                if (categoryName.includes('_') || categoryName.toLowerCase().includes('filename')) {
                    console.warn(`   ⚠️  Invalid category name detected: "${categoryName}", using fallback`);
                    // Use first meaningful keyword instead
                    const fallbackName = clusterKeywords[0].charAt(0).toUpperCase() + clusterKeywords[0].slice(1) + ' Documents';
                    namedClusters.push({
                        ...cluster,
                        name: fallbackName,
                        keywords: clusterKeywords,
                        confidence: 0.6,
                        method: 'keyword-fallback'
                    });
                    console.log(`   Cluster ${i + 1}: "${fallbackName}" (fallback, ${cluster.documents.length} docs)`);
                } else {
                    namedClusters.push({
                        ...cluster,
                        name: categoryName,
                        keywords: clusterKeywords,
                        confidence: 0.7,
                        method: 'keyword-based'
                    });
                    console.log(`   Cluster ${i + 1}: "${categoryName}" (keyword-based, ${cluster.documents.length} docs)`);
                }
                continue;
            }

            // Fallback to keyword-based approach
            const words = combinedText
                .toLowerCase()
                .split(/\s+/)
                .filter(w => w.length > 4)
                .filter(w => !this.isStopWord(w));

            const wordFreq = {};
            words.forEach(w => {
                wordFreq[w] = (wordFreq[w] || 0) + 1;
            });

            const topWords = Object.entries(wordFreq)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([word]) => word);

            let categoryName;
            if (topWords.length > 0) {
                const themes = this.detectTheme(topWords, combinedText);

                if (themes) {
                    categoryName = themes;
                } else {
                    categoryName = topWords[0].charAt(0).toUpperCase() + topWords[0].slice(1);
                    if (topWords.length > 1) {
                        categoryName += ` & ${topWords[1].charAt(0).toUpperCase() + topWords[1].slice(1)}`;
                    }
                }
            } else {
                categoryName = 'Uncategorized';
            }

            namedClusters.push({
                ...cluster,
                name: categoryName,
                keywords: topWords,
                confidence: 0.5,
                method: 'keyword-based'
            });

            console.log(`Cluster ${i + 1}: "${categoryName}" (${cluster.documents.length} docs)`);
        }

        return namedClusters;
    }

    /**
     * Detect theme from keywords and text
     * Enhanced with multilingual support
     */
    detectTheme(keywords, textSamples) {
        const text = textSamples.toLowerCase();

        // Travel-related (multilingual)
        if (/(travel|destination|visit|tour|trip|journey|explore|country|city|hotel|viaje|destino|turismo|voyage)/i.test(text)) {
            return 'Travel & Tourism';
        }

        // Food/Recipe-related (multilingual)
        if (/(recipe|ingredient|cook|bake|food|dish|meal|cuisine|pizza|pasta|receta|cocina|comida|cuisine|nourriture)/i.test(text)) {
            return 'Recipes & Cooking';
        }

        // Fitness/Health-related (multilingual)
        if (/(fitness|exercise|workout|training|muscle|strength|cardio|yoga|health|ejercicio|salud|santé)/i.test(text)) {
            return 'Fitness & Health';
        }

        // Technology-related (multilingual)
        if (/(technology|software|computer|programming|code|data|system|cloud|blockchain|artificial|intelligence|tecnología|software|ordenador|technologie|logiciel)/i.test(text)) {
            return 'Technology';
        }

        // Business-related (multilingual)
        if (/(business|market|company|finance|investment|strategy|management|negocio|empresa|finanzas|affaires|entreprise)/i.test(text)) {
            return 'Business & Finance';
        }

        // Education-related (multilingual)
        if (/(education|learning|study|course|student|teacher|school|university|educación|estudiante|profesor|éducation|étudiant)/i.test(text)) {
            return 'Education';
        }

        // Science-related
        if (/(science|research|experiment|theory|biology|chemistry|physics|ciencia|investigación|recherche)/i.test(text)) {
            return 'Science';
        }

        // Medical-related
        if (/(medical|health|doctor|patient|hospital|medicine|treatment|médico|hospital|medicina|médecin|hôpital)/i.test(text)) {
            return 'Medical & Health';
        }

        // Legal-related
        if (/(legal|law|court|attorney|lawyer|contract|regulation|legal|abogado|contrato|avocat|tribunal)/i.test(text)) {
            return 'Legal';
        }

        // Arts-related
        if (/(art|artist|painting|music|dance|theater|creative|design|arte|música|danza|musique|théâtre)/i.test(text)) {
            return 'Arts & Culture';
        }

        // Sports-related
        if (/(sport|game|team|player|match|competition|football|basketball|deporte|equipo|jugador)/i.test(text)) {
            return 'Sports';
        }

        // Entertainment-related
        if (/(entertainment|movie|film|television|show|actor|cinema|película|cine|cinéma|film)/i.test(text)) {
            return 'Entertainment';
        }

        return null;
    }

    /**
     * Simple stop words list
     */
    isStopWord(word) {
        const stopWords = new Set([
            'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her',
            'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how',
            'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'boy', 'did',
            'its', 'let', 'put', 'say', 'she', 'too', 'use', 'this', 'that', 'with',
            'from', 'have', 'they', 'will', 'your', 'what', 'been', 'more', 'when',
            'some', 'than', 'them', 'very', 'were', 'about', 'after', 'before'
        ]);
        return stopWords.has(word);
    }

    /**
     * Update documents with discovered categories
     * Enhanced with AI classification metadata
     */
    async updateDocumentCategories(userId, clusters) {
        for (const cluster of clusters) {
            const documentIds = cluster.documents.map(d => d.documentId);

            // Update embeddings with category (primary storage since documents don't exist)
            const embeddingResult = await Embedding.updateMany(
                {
                    userId,
                    documentId: { $in: documentIds }
                },
                {
                    $set: {
                        'metadata.category': cluster.name,
                        'metadata.clusterKeywords': cluster.keywords || [],
                        'metadata.classifiedAt': new Date(),
                        'metadata.classificationMethod': cluster.method || 'clustering',
                        'metadata.confidence': cluster.confidence || 1.0
                    }
                }
            );

            console.log(`✅ Updated ${embeddingResult.modifiedCount} embeddings in cluster "${cluster.name}"`);

            // Also try to update documents if they exist (for future compatibility)
            const docResult = await Document.updateMany(
                {
                    userId,
                    fileName: { $in: documentIds }
                },
                {
                    $set: {
                        category: cluster.name,
                        classificationMetadata: {
                            confidence: cluster.confidence || 1.0,
                            method: cluster.method || 'clustering',
                            keywords: cluster.keywords || [],
                            isUserVerified: false,
                            classifiedAt: new Date(),
                            clusterKeywords: cluster.keywords || []
                        }
                    }
                }
            );

            if (docResult.modifiedCount > 0) {
                console.log(`✅ Updated ${docResult.modifiedCount} documents in cluster "${cluster.name}"`);
            }
        }

        console.log(`\n✅ Updated ${clusters.length} clusters in database`);
    }
}

export default new ClusteringService();
