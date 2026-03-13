import Embedding from "../models/embeddingSchema.js";
import Document from "../models/documentSchema.js";
import taxonomyService from "./taxonomyService.js";
import { generateSingleEmbedding } from "./embeddingService.js";
import { cosineSimilarity } from "../utils/vectorUtils.js";

/**
 * ClassificationService
 * Analyzes documents and assigns categories using AI-powered classification
 */
class ClassificationService {
    constructor() {
        // Cache for category embeddings to avoid regenerating
        this.categoryEmbeddingCache = new Map();
    }

    /**
     * Get relevance label based on confidence score
     * @param {number} confidence - Confidence score (0-1)
     * @returns {string} Relevance label
     */
    getRelevanceLabel(confidence) {
        if (confidence > 0.8) {return 'Excellent match';}
        if (confidence > 0.6) {return 'Good match';}
        if (confidence > 0.4) {return 'Fair match';}
        if (confidence > 0.2) {return 'Poor match';}
        return 'Low relevance';
    }

    /**
     * Generate embedding for a category based on its metadata
     * @param {Object} category - Category object with name, description, keywords
     * @returns {Promise<number[]>} Category embedding vector
     */
    async generateCategoryEmbedding(category) {
        try {
            // Create a rich text representation of the category
            const categoryText = [
                category.name,
                category.description || '',
                ...(category.keywords || [])
            ].filter(Boolean).join(' ');

            const embedding = await generateSingleEmbedding(categoryText);
            return embedding;
        } catch (error) {
            console.error(`Error generating embedding for category ${category.name}:`, error);
            throw error;
        }
    }

    /**
     * Get or generate category embeddings with caching
     * @param {string} userId - User ID
     * @param {Array} categories - Array of category objects
     * @returns {Promise<Map>} Map of category ID to embedding
     */
    async getCategoryEmbeddings(userId, categories) {
        const cacheKey = `${userId}_${categories.map(c => c.id).join('_')}`;

        if (this.categoryEmbeddingCache.has(cacheKey)) {
            return this.categoryEmbeddingCache.get(cacheKey);
        }

        const categoryEmbeddings = new Map();

        for (const category of categories) {
            try {
                const embedding = await this.generateCategoryEmbedding(category);
                categoryEmbeddings.set(category.id, {
                    embedding,
                    name: category.name,
                    ...category
                });
            } catch (error) {
                console.error(`Failed to generate embedding for category ${category.name}:`, error);
            }
        }

        // Cache for 1 hour; unref timer so it doesn't keep event loop alive in tests
        this.categoryEmbeddingCache.set(cacheKey, categoryEmbeddings);
        const timer = setTimeout(() => {
            this.categoryEmbeddingCache.delete(cacheKey);
        }, 3600000);
        if (typeof timer.unref === 'function') {
            timer.unref();
        }

        return categoryEmbeddings;
    }

    /**
     * Calculate category scores using cosine similarity
     * @param {number[]} documentEmbedding - Document embedding vector
     * @param {Object} taxonomy - User's taxonomy with categories
     * @returns {Promise<Array>} Array of {categoryId, categoryName, score} sorted by score
     */
    async calculateCategoryScores(documentEmbedding, taxonomy) {
        try {
            const categoryEmbeddings = await this.getCategoryEmbeddings(
                taxonomy.userId,
                taxonomy.categories
            );

            const scores = [];

            for (const [categoryId, categoryData] of categoryEmbeddings) {
                const similarity = cosineSimilarity(documentEmbedding, categoryData.embedding);
                const clampedSimilarity = Math.max(0, Math.min(1, similarity));

                scores.push({
                    categoryId,
                    categoryName: categoryData.name,
                    score: clampedSimilarity,
                    confidence: clampedSimilarity,
                });
            }

            // Sort by score descending
            scores.sort((a, b) => b.score - a.score);

            return scores;
        } catch (error) {
            console.error('Error calculating category scores:', error);
            throw error;
        }
    }

    /**
     * Classify a single document
     * @param {string} documentId - Document ID or filename
     * @param {string} userId - User ID
     * @returns {Promise<Object>} Classification result with category and confidence
     */
    async classifyDocument(documentId, userId) {
        try {
            console.log(`\n🔍 Classifying document ${documentId} for user ${userId}`);

            // Get document embedding
            const embeddingRecord = await Embedding.findOne({ userId, documentId });
            console.log(`   Embedding found: ${embeddingRecord ? 'Yes' : 'No'}`);

            if (!embeddingRecord) {
                throw new Error(`No embedding found for document ${documentId}`);
            }

            // Get user's taxonomy
            const taxonomy = await taxonomyService.getUserTaxonomy(userId);

            if (!taxonomy || !taxonomy.categories || taxonomy.categories.length === 0) {
                throw new Error('No taxonomy found for user');
            }

            // Calculate category scores
            const scores = await this.calculateCategoryScores(embeddingRecord.embedding, taxonomy);

            // Get top category
            const topCategory = scores[0];
            const confidence = topCategory.score;

            // Apply confidence threshold
            let assignedCategory = 'Uncategorized';
            let isConfident = false;

            if (confidence >= 0.6) {
                assignedCategory = topCategory.categoryName;
                isConfident = true;
            }

            // Update document with classification
            // Try to find document by ID first, then by fileName
            let document = null;

            // Check if documentId looks like a MongoDB ObjectId
            if (documentId.match(/^[0-9a-fA-F]{24}$/)) {
                document = await Document.findOne({ _id: documentId, userId });
            }

            // If not found, try by fileName
            if (!document) {
                document = await Document.findOne({ fileName: documentId, userId });
            }

            if (document) {
                // Only update if not user-verified
                if (!document.classificationMetadata?.isUserVerified) {
                    document.category = assignedCategory;
                    document.classificationMetadata = {
                        confidence,
                        suggestedCategories: scores.slice(0, 3).map(s => ({
                            category: s.categoryName,
                            confidence: s.score
                        })),
                        isUserVerified: false,
                        classifiedAt: new Date(),
                        lastClassifiedAt: new Date(),
                    };
                    await document.save();
                }
            } else {
                // If no Document record exists, store classification in embedding metadata
                console.log(`   No Document record found, storing in embedding metadata`);
                embeddingRecord.metadata = {
                    ...embeddingRecord.metadata,
                    category: assignedCategory,
                    classificationMetadata: {
                        confidence,
                        suggestedCategories: scores.slice(0, 3).map(s => ({
                            category: s.categoryName,
                            confidence: s.score
                        })),
                        isUserVerified: false,
                        classifiedAt: new Date(),
                        lastClassifiedAt: new Date(),
                    }
                };
                await embeddingRecord.save();
                console.log(`   📝 Stored classification in embedding metadata`);
            }

            console.log(`   ✅ Classified as "${assignedCategory}" with ${(confidence * 100).toFixed(1)}% confidence`);

            return {
                success: true,
                category: assignedCategory,
                confidence,
                isConfident,
                relevanceLabel: this.getRelevanceLabel(confidence),
                suggestions: scores.slice(0, 3),
            };
        } catch (error) {
            console.error(`Error classifying document ${documentId}:`, error);
            return {
                success: false,
                category: 'Uncategorized',
                confidence: 0,
                error: error.message,
            };
        }
    }

    /**
     * Get classification suggestions for a document
     * @param {string} documentId - Document ID or filename
     * @param {string} userId - User ID
     * @param {number} topK - Number of suggestions (default 3)
     * @returns {Promise<Array>} Top category suggestions with confidence scores
     */
    async getSuggestions(documentId, userId, topK = 3) {
        try {
            // Get document embedding
            const embeddingRecord = await Embedding.findOne({ userId, documentId });

            if (!embeddingRecord) {
                throw new Error(`No embedding found for document ${documentId}`);
            }

            // Get user's taxonomy
            const taxonomy = await taxonomyService.getUserTaxonomy(userId);

            if (!taxonomy || !taxonomy.categories || taxonomy.categories.length === 0) {
                return [];
            }

            // Calculate category scores
            const scores = await this.calculateCategoryScores(embeddingRecord.embedding, taxonomy);

            // Return top K suggestions
            return scores.slice(0, topK).map(s => ({
                category: s.categoryName,
                categoryId: s.categoryId,
                confidence: s.score,
                confidencePercentage: Math.round(s.score * 100),
                relevanceLabel: this.getRelevanceLabel(s.score),
            }));
        } catch (error) {
            console.error(`Error getting suggestions for document ${documentId}:`, error);
            throw error;
        }
    }

    /**
     * Classify multiple documents in batch
     * @param {string[]} documentIds - Array of document IDs
     * @param {string} userId - User ID
     * @param {Function} progressCallback - Optional callback(current, total)
     * @returns {Promise<Object>} Batch classification results
     */
    async classifyBatch(documentIds, userId, progressCallback = null) {
        try {
            console.log(`\n📦 Batch classifying ${documentIds.length} documents for user ${userId}`);

            const results = {
                total: documentIds.length,
                processed: 0,
                failed: 0,
                classifications: [],
                errors: [],
            };

            for (let i = 0; i < documentIds.length; i++) {
                const documentId = documentIds[i];

                try {
                    const result = await this.classifyDocument(documentId, userId);

                    if (result.success) {
                        results.processed++;
                        results.classifications.push({
                            documentId,
                            category: result.category,
                            confidence: result.confidence,
                        });
                    } else {
                        results.failed++;
                        results.errors.push({
                            documentId,
                            error: result.error,
                        });
                    }
                } catch (error) {
                    results.failed++;
                    results.errors.push({
                        documentId,
                        error: error.message,
                    });
                }

                // Call progress callback
                if (progressCallback) {
                    progressCallback(i + 1, documentIds.length);
                }
            }

            console.log(`✅ Batch complete: ${results.processed} processed, ${results.failed} failed`);

            return results;
        } catch (error) {
            console.error('Error in batch classification:', error);
            throw error;
        }
    }

    /**
     * Clear category embedding cache (call when taxonomy changes)
     * @param {string} userId - User ID (optional, clears all if not provided)
     */
    clearCache(userId = null) {
        if (userId) {
            // Clear cache for specific user
            for (const key of this.categoryEmbeddingCache.keys()) {
                if (key.startsWith(userId)) {
                    this.categoryEmbeddingCache.delete(key);
                }
            }
            console.log(`Cleared category embedding cache for user ${userId}`);
        } else {
            // Clear all cache
            this.categoryEmbeddingCache.clear();
            console.log('Cleared all category embedding cache');
        }
    }
}

export default new ClassificationService();
