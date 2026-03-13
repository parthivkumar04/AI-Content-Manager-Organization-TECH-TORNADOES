import Groq from 'groq-sdk';

/**
 * GroqClassificationService
 * 
 * Uses Groq's fast LLM API for intelligent document classification
 * Much better than keyword-based classification
 */
class GroqClassificationService {
    constructor() {
        this.client = null;
        this.isEnabled = false;
    }

    /**
     * Initialize Groq client
     */
    initialize() {
        const apiKey = process.env.GROQ_API_KEY;

        if (!apiKey) {
            console.log('⚠️  Groq API key not found, using keyword-based classification');
            this.isEnabled = false;
            return false;
        }

        try {
            this.client = new Groq({ apiKey });
            this.isEnabled = true;
            console.log('✅ Groq AI classification enabled');
            return true;
        } catch (error) {
            console.error('Failed to initialize Groq:', error);
            this.isEnabled = false;
            return false;
        }
    }

    /**
     * Classify a cluster of documents using Groq AI
     * 
     * @param {Array} documents - Array of document objects with text content
     * @param {Array} keywords - Extracted keywords from documents
     * @returns {Promise<Object>} Classification result with category name
     */
    async classifyCluster(documents, keywords) {
        if (!this.isEnabled) {
            return null;
        }

        try {
            // Prepare document summaries
            const docSummaries = documents.slice(0, 5).map((doc, idx) => {
                const fileName = doc.metadata?.fileName || doc.documentId || `Document ${idx + 1}`;
                const language = doc.metadata?.language || 'Unknown';
                const textSnippet = doc.textContent ? doc.textContent.slice(0, 300) : 'No content';

                return `File ${idx + 1}: "${fileName}" (${language})\nContent: ${textSnippet}...`;
            }).join('\n\n');

            const keywordList = keywords.slice(0, 10).join(', ');

            // Create prompt for Groq
            const prompt = `You are a document classification expert. Analyze these ${documents.length} similar documents and create ONE concise category name that describes what they are about.

Documents:
${docSummaries}

Common keywords: ${keywordList}

Rules:
1. Create a SHORT, descriptive category name (2-4 words max)
2. Use proper capitalization (e.g., "Meeting Notes", "Financial Reports")
3. Be specific based on the actual content
4. If documents are in different languages but same topic, use English category name
5. Common categories: Meeting Notes, Project Planning, Financial Documents, Reports & Analysis, Technical Documentation, Legal Documents, Personal Notes, Research Papers, etc.
6. DO NOT use generic names like "Documents" or "Files"
7. DO NOT include file types or formats in the name

Respond with ONLY the category name, nothing else.`;

            const completion = await this.client.chat.completions.create({
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                model: 'llama-3.1-8b-instant', // Fast and good
                temperature: 0.3, // Lower = more consistent
                max_tokens: 10, // Very short response - just category name
                stop: ['\n', '.', ','], // Stop at newline or punctuation
            });

            let categoryName = completion.choices[0]?.message?.content?.trim();

            // Clean up the response - remove any extra text
            if (categoryName) {
                // Take only the first line
                categoryName = categoryName.split('\n')[0].trim();
                // Remove quotes if present
                categoryName = categoryName.replace(/^["']|["']$/g, '');
                // Take only first 4 words max
                const words = categoryName.split(' ');
                if (words.length > 4) {
                    categoryName = words.slice(0, 4).join(' ');
                }
            }

            if (!categoryName || categoryName.length > 50 || categoryName.length < 3) {
                console.warn('Invalid Groq response, using fallback');
                return null;
            }

            // Validate category name
            if (categoryName.toLowerCase().includes('file') ||
                categoryName.toLowerCase().includes('document') && categoryName.split(' ').length === 1) {
                console.warn('Generic category name from Groq, using fallback');
                return null;
            }

            console.log(`   🤖 Groq suggested: "${categoryName}"`);

            return {
                category: categoryName,
                confidence: 0.9,
                method: 'groq-ai'
            };

        } catch (error) {
            console.error('Groq classification error:', error.message);
            return null;
        }
    }

    /**
     * Classify multiple clusters in batch
     * 
     * @param {Array} clusters - Array of cluster objects
     * @returns {Promise<Array>} Array of classification results
     */
    async classifyBatch(clusters) {
        if (!this.isEnabled) {
            return [];
        }

        const results = [];

        for (const cluster of clusters) {
            try {
                const result = await this.classifyCluster(
                    cluster.documents,
                    cluster.keywords || []
                );
                results.push(result);
            } catch (error) {
                console.error('Error classifying cluster:', error);
                results.push(null);
            }
        }

        return results;
    }

    /**
     * Check if Groq is available
     */
    isAvailable() {
        return this.isEnabled && this.client !== null;
    }
}

// Export singleton instance
export default new GroqClassificationService();
