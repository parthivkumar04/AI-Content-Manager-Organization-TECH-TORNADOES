import classificationService from "../services/classificationService.js";
import clusteringService from "../services/clusteringService.js";
import Document from "../models/documentSchema.js";
import Embedding from "../models/embeddingSchema.js";

/**
 * Classify a single document
 * POST /api/classification/classify
 * Body: { documentId: string }
 */
export async function classifyDocument(req, res) {
    try {
        const userId = req.user.id;
        const { documentId } = req.body;

        if (!documentId) {
            return res.status(400).json({
                success: false,
                message: 'documentId is required',
            });
        }

        console.log(`🔍 Classifying document ${documentId} for user ${userId}`);

        const result = await classificationService.classifyDocument(documentId, userId);

        if (result.success) {
            res.json({
                success: true,
                category: result.category,
                confidence: result.confidence,
                confidencePercentage: Math.round(result.confidence * 100),
                isConfident: result.isConfident,
                relevanceLabel: result.relevanceLabel,
                suggestions: result.suggestions,
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Classification failed',
                error: result.error,
                fallback: {
                    category: 'Uncategorized',
                    confidence: 0,
                },
            });
        }
    } catch (error) {
        console.error('Error classifying document:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to classify document',
            error: error.message,
            fallback: {
                category: 'Uncategorized',
                confidence: 0,
            },
        });
    }
}

/**
 * Classify multiple documents in batch
 * POST /api/classification/classify-batch
 * Body: { documentIds: string[] }
 */
export async function classifyBatch(req, res) {
    try {
        const userId = req.user.id;
        const { documentIds } = req.body;

        if (!documentIds || !Array.isArray(documentIds) || documentIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'documentIds array is required',
            });
        }

        console.log(`📦 Batch classifying ${documentIds.length} documents for user ${userId}`);

        const results = await classificationService.classifyBatch(documentIds, userId);

        res.json({
            success: true,
            message: 'Batch classification completed',
            results: {
                total: results.total,
                processed: results.processed,
                failed: results.failed,
                classifications: results.classifications,
                errors: results.errors,
            },
        });
    } catch (error) {
        console.error('Error in batch classification:', error);
        res.status(500).json({
            success: false,
            message: 'Batch classification failed',
            error: error.message,
        });
    }
}

/**
 * Get classification suggestions for a document
 * GET /api/classification/suggestions/:documentId
 */
export async function getSuggestions(req, res) {
    try {
        const userId = req.user.id;
        const { documentId } = req.params;
        const topK = parseInt(req.query.topK) || 3;

        if (!documentId) {
            return res.status(400).json({
                success: false,
                message: 'documentId is required',
            });
        }

        console.log(`💡 Getting suggestions for document ${documentId}`);

        const suggestions = await classificationService.getSuggestions(documentId, userId, topK);

        res.json({
            success: true,
            suggestions,
        });
    } catch (error) {
        console.error('Error getting suggestions:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get suggestions',
            error: error.message,
        });
    }
}

/**
 * Cluster documents using unsupervised learning
 * POST /api/classification/cluster
 * Body: { similarityThreshold: number (optional, default 0.7) }
 */
export async function clusterDocuments(req, res) {
    try {
        const userId = req.user.id;
        const { similarityThreshold = 0.6 } = req.body;

        console.log(`\n🔬 === CLUSTERING REQUEST ===`);
        console.log(`User ID: ${userId}`);
        console.log(`Threshold: ${similarityThreshold}`);

        const result = await clusteringService.clusterDocuments(userId, similarityThreshold);

        console.log(`\n📤 Clustering result:`, JSON.stringify(result, null, 2));

        if (result.success) {
            res.json({
                success: true,
                message: "Documents clustered successfully",
                clusters: result.clusters,
            });
        } else {
            console.error(`❌ Clustering failed: ${result.message}`);
            res.status(500).json({
                success: false,
                message: result.message || "Clustering failed",
            });
        }
    } catch (error) {
        console.error("❌ Error clustering documents:", error);
        console.error("Stack trace:", error.stack);
        res.status(500).json({
            success: false,
            message: "Failed to cluster documents",
            error: error.message,
        });
    }
}

/**
 * Manually override document category
 * PUT /api/classification/override
 * Body: { documentId: string, category: string }
 */
export async function overrideCategory(req, res) {
    try {
        const userId = req.user.id;
        const { documentId, category } = req.body;

        if (!documentId || !category) {
            return res.status(400).json({
                success: false,
                message: 'documentId and category are required',
            });
        }

        console.log(`✏️  Overriding category for document ${documentId} to "${category}"`);

        // Find document
        const document = await Document.findOne({
            userId,
            $or: [
                { _id: documentId },
                { fileName: documentId }
            ]
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document not found',
            });
        }

        // Update category and mark as user-verified
        document.category = category;

        if (!document.classificationMetadata) {
            document.classificationMetadata = {};
        }

        document.classificationMetadata.isUserVerified = true;
        document.classificationMetadata.lastClassifiedAt = new Date();

        await document.save();

        res.json({
            success: true,
            message: 'Category updated successfully',
            category,
            isUserVerified: true,
        });
    } catch (error) {
        console.error('Error overriding category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to override category',
            error: error.message,
        });
    }
}


/**
 * Get categories for all documents
 * GET /api/classification/categories
 */
export async function getCategories(req, res) {
    try {
        const userId = req.user.id;

        const embeddings = await Embedding.find({ userId }).select('documentId metadata').lean();

        const categories = {};
        embeddings.forEach(emb => {
            categories[emb.documentId] = emb.metadata?.category || 'Uncategorized';
        });

        res.json({
            success: true,
            categories
        });
    } catch (error) {
        console.error("Error getting categories:", error);
        res.status(500).json({
            success: false,
            message: "Failed to get categories",
            error: error.message,
        });
    }
}
