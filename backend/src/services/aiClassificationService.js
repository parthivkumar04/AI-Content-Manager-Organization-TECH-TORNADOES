import { AI_MODELS, CLASSIFICATION_CONFIG, STOPWORDS, DOMAIN_CATEGORIES } from '../config/aiModels.js';

/**
 * AIClassificationService
 * 
 * Provides AI-powered document classification using Transformers.js
 * Features:
 * - Multilingual keyword extraction
 * - Zero-shot classification
 * - Enhanced embeddings for semantic understanding
 * - Fallback to keyword-based classification
 */
class AIClassificationService {
    constructor() {
        this.embeddingModel = null;
        this.classificationModel = null;
        this.isInitialized = false;
        this.isInitializing = false;
        this.initializationError = null;
    }

    /**
     * Initialize AI models (lazy loading)
     * Models are downloaded on first use and cached locally
     */
    async initialize() {
        // If already initialized, return immediately
        if (this.isInitialized) {
            return true;
        }

        // If currently initializing, wait for it to complete
        if (this.isInitializing) {
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (this.isInitialized || this.initializationError) {
                        clearInterval(checkInterval);
                        resolve(this.isInitialized);
                    }
                }, 100);
            });
        }

        this.isInitializing = true;

        try {
            console.log('🤖 Initializing AI classification models...');
            console.log(`   Embedding model: ${AI_MODELS.embedding.name} (~${AI_MODELS.embedding.size})`);
            console.log(`   Classification model: ${AI_MODELS.classification.name} (~${AI_MODELS.classification.size})`);

            // Dynamically import Transformers.js
            const { pipeline, env } = await import('@xenova/transformers');

            // Set cache directory if configured
            if (CLASSIFICATION_CONFIG.cacheDir) {
                env.cacheDir = CLASSIFICATION_CONFIG.cacheDir;
            }

            // Disable local model loading (use remote models)
            env.allowLocalModels = false;

            // Initialize embedding model
            console.log('   Loading embedding model...');
            this.embeddingModel = await pipeline(
                AI_MODELS.embedding.task,
                AI_MODELS.embedding.name
            );
            console.log('   ✅ Embedding model loaded');

            // Initialize classification model
            console.log('   Loading classification model...');
            this.classificationModel = await pipeline(
                AI_MODELS.classification.task,
                AI_MODELS.classification.name
            );
            console.log('   ✅ Classification model loaded');

            this.isInitialized = true;
            this.isInitializing = false;
            console.log('✅ AI classification models initialized successfully');

            return true;
        } catch (error) {
            this.initializationError = error;
            this.isInitializing = false;
            console.error('❌ Failed to initialize AI models:', error);
            console.error('   Falling back to keyword-based classification');
            return false;
        }
    }

    /**
     * Check if AI classification is available
     */
    isAvailable() {
        return CLASSIFICATION_CONFIG.enabled && this.isInitialized;
    }

    /**
     * Extract keywords from document text
     * Supports multiple languages with stopword filtering
     * 
     * @param {string} text - Document text
     * @param {string} language - Language code (en, es, fr, de, etc.)
     * @returns {string[]} Array of extracted keywords
     */
    extractKeywords(text, language = 'en') {
        if (!text || text.trim().length === 0) {
            return [];
        }

        try {
            // Normalize text: lowercase and remove special characters
            const normalized = text
                .toLowerCase()
                .replace(/[^\w\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            // Split into words
            const words = normalized.split(' ');

            // Get stopwords for language (fallback to English)
            const langCode = language.toLowerCase().slice(0, 2);
            const stopwords = STOPWORDS[langCode] || STOPWORDS.en;

            // Filter and count word frequency
            const wordFreq = {};
            for (const word of words) {
                // Skip short words, numbers, and stopwords
                if (word.length <= 3 || /^\d+$/.test(word) || stopwords.has(word)) {
                    continue;
                }

                wordFreq[word] = (wordFreq[word] || 0) + 1;
            }

            // Sort by frequency and get top keywords
            const keywords = Object.entries(wordFreq)
                .sort((a, b) => b[1] - a[1])
                .slice(0, CLASSIFICATION_CONFIG.keywordCount)
                .map(([word]) => word);

            return keywords;
        } catch (error) {
            console.error('Error extracting keywords:', error);
            return [];
        }
    }

    /**
     * Extract keywords using basic method (fallback when config not available)
     * 
     * @param {string} text - Document text
     * @returns {string[]} Array of extracted keywords
     */
    extractKeywordsBasic(text) {
        if (!text || text.trim().length === 0) {
            return [];
        }

        try {
            // Basic stopwords + file-related terms to filter out
            const basicStopwords = new Set(['the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'was', 'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two', 'way', 'who', 'this', 'that', 'with', 'from', 'have', 'they', 'will', 'your', 'what', 'been', 'more', 'when', 'some', 'than', 'them', 'very', 'were', 'file', 'filename', 'type', 'document', 'text', 'plain', 'docx', 'xlsx', 'pdf', 'txt']);

            const normalized = text
                .toLowerCase()
                .replace(/[^\w\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            const words = normalized.split(' ');
            const wordFreq = {};

            for (const word of words) {
                if (word.length > 3 && !/^\d+$/.test(word) && !basicStopwords.has(word)) {
                    wordFreq[word] = (wordFreq[word] || 0) + 1;
                }
            }

            return Object.entries(wordFreq)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 10)
                .map(([word]) => word);
        } catch (error) {
            console.error('Error in basic keyword extraction:', error);
            return [];
        }
    }

    /**
     * Generate category name directly from keywords
     * Creates natural, descriptive categories based on actual document content
     * 
     * @param {string[]} keywords - Extracted keywords (sorted by frequency)
     * @param {string} text - Optional full text for context
     * @returns {string} Generated category name
     */
    generateCategoryFromKeywords(keywords, text = '') {
        if (!keywords || keywords.length === 0) {
            return 'Uncategorized';
        }

        // Take top keywords
        const topKeywords = keywords.slice(0, 5);

        // Detect common patterns and create meaningful names
        const keywordStr = topKeywords.join(' ').toLowerCase();

        // Check for common document types
        if (/(meeting|agenda|minutes|discussion|action)/i.test(keywordStr)) {
            return 'Meeting Notes';
        }
        if (/(project|plan|timeline|milestone|deliverable)/i.test(keywordStr)) {
            return 'Project Planning';
        }
        if (/(report|analysis|summary|findings|results)/i.test(keywordStr)) {
            return 'Reports & Analysis';
        }
        if (/(invoice|payment|receipt|billing|transaction)/i.test(keywordStr)) {
            return 'Financial Documents';
        }
        if (/(contract|agreement|terms|legal|policy)/i.test(keywordStr)) {
            return 'Legal Documents';
        }
        if (/(email|message|correspondence|communication)/i.test(keywordStr)) {
            return 'Communications';
        }
        if (/(presentation|slides|deck|pitch)/i.test(keywordStr)) {
            return 'Presentations';
        }
        if (/(research|study|paper|article|journal)/i.test(keywordStr)) {
            return 'Research Documents';
        }
        if (/(data|dataset|statistics|metrics|analytics)/i.test(keywordStr)) {
            return 'Data & Analytics';
        }
        if (/(design|mockup|wireframe|prototype|sketch)/i.test(keywordStr)) {
            return 'Design Documents';
        }
        if (/(code|programming|software|development|script)/i.test(keywordStr)) {
            return 'Technical Documentation';
        }
        if (/(manual|guide|tutorial|instructions|howto)/i.test(keywordStr)) {
            return 'Guides & Manuals';
        }
        if (/(note|notes|memo|reminder|todo)/i.test(keywordStr)) {
            return 'Personal Notes';
        }

        // If no pattern matches, create descriptive name from top keywords
        const capitalizedKeywords = topKeywords.slice(0, 2).map(kw =>
            kw.charAt(0).toUpperCase() + kw.slice(1)
        );

        if (capitalizedKeywords.length === 1) {
            return `${capitalizedKeywords[0]} Documents`;
        } else {
            return `${capitalizedKeywords[0]} & ${capitalizedKeywords[1]}`;
        }
    }

    /**
     * Format domain name to readable category name
     * 
     * @param {string} domain - Domain key (e.g., 'real_estate')
     * @returns {string} Formatted category name (e.g., 'Real Estate')
     */
    formatCategoryName(domain) {
        // Convert snake_case to Title Case
        return domain
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    /**
     * Classify document by generating category name from content
     * Creates natural categories based on actual keywords found
     * 
     * @param {string} text - Document text
     * @param {string} fileName - Document filename
     * @param {string} language - Document language
     * @returns {Promise<Object>} Classification result with category and confidence
     */
    async classifyDocument(text, fileName = '', language = 'en') {
        try {
            // Step 1: Extract keywords from document (always works)
            const keywords = this.extractKeywords(text, language);

            // If no readable content at all
            if (keywords.length === 0 && text.trim().length < 10) {
                return {
                    category: 'Uncategorized',
                    confidence: 0,
                    method: 'no-content',
                    keywords: [],
                    alternatives: []
                };
            }

            // Step 2: Generate category name directly from keywords
            const categoryName = this.generateCategoryFromKeywords(keywords);

            return {
                category: categoryName,
                confidence: keywords.length > 0 ? 0.8 : 0,
                method: 'keyword-based',
                keywords,
                alternatives: []
            };
        } catch (error) {
            console.error('Error in classifyDocument:', error);
            return {
                category: 'Uncategorized',
                confidence: 0,
                method: 'error',
                keywords: [],
                alternatives: [],
                error: error.message
            };
        }
    }

    /**
     * Generate enhanced embedding for document text
     * Uses multilingual embedding model for better semantic understanding
     * 
     * @param {string} text - Document text
     * @returns {Promise<number[]>} Embedding vector
     */
    async getEnhancedEmbedding(text) {
        try {
            if (!this.isAvailable()) {
                throw new Error('AI models not initialized');
            }

            // Truncate text to max length
            const truncatedText = text.slice(0, CLASSIFICATION_CONFIG.maxTextLength);

            // Generate embedding
            const output = await this.embeddingModel(truncatedText, {
                pooling: 'mean',
                normalize: true
            });

            // Convert to array
            const embedding = Array.from(output.data);

            return embedding;
        } catch (error) {
            console.error('Error generating enhanced embedding:', error);
            throw error;
        }
    }

    /**
     * Batch classify multiple documents
     * More efficient than classifying one by one
     * 
     * @param {Array<{text: string, fileName: string, language: string}>} documents
     * @returns {Promise<Array>} Array of classification results
     */
    async classifyBatch(documents) {
        const results = [];

        for (const doc of documents) {
            try {
                const result = await this.classifyDocument(
                    doc.text,
                    doc.fileName,
                    doc.language
                );
                results.push({
                    fileName: doc.fileName,
                    ...result
                });
            } catch (error) {
                console.error(`Error classifying ${doc.fileName}:`, error);
                results.push({
                    fileName: doc.fileName,
                    category: 'Uncategorized',
                    confidence: 0,
                    method: 'error',
                    error: error.message
                });
            }
        }

        return results;
    }

    /**
     * Dispose of models to free memory
     */
    async dispose() {
        try {
            if (this.embeddingModel && typeof this.embeddingModel.dispose === 'function') {
                await this.embeddingModel.dispose();
            }
            if (this.classificationModel && typeof this.classificationModel.dispose === 'function') {
                await this.classificationModel.dispose();
            }
            this.embeddingModel = null;
            this.classificationModel = null;
            this.isInitialized = false;
            console.log('✅ AI models disposed');
        } catch (error) {
            console.error('Error disposing AI models:', error);
        }
    }
}

// Export singleton instance
export default new AIClassificationService();
