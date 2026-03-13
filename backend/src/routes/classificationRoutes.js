import express from "express";
import {
    classifyDocument,
    classifyBatch,
    getSuggestions,
    overrideCategory,
    clusterDocuments,
    getCategories,
} from "../controllers/classificationController.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

/**
 * All classification routes require authentication
 * Users can only classify their own documents
 */

// Classify a single document
// POST /api/classification/classify
// Body: { documentId: string }
router.post("/classify", authenticate, classifyDocument);

// Classify multiple documents in batch
// POST /api/classification/classify-batch
// Body: { documentIds: string[] }
router.post("/classify-batch", authenticate, classifyBatch);

// Get classification suggestions for a document
// GET /api/classification/suggestions/:documentId
// Query: ?topK=3 (optional)
router.get("/suggestions/:documentId", authenticate, getSuggestions);

// Cluster documents using unsupervised learning
// POST /api/classification/cluster
// Body: { similarityThreshold: number (optional) }
router.post("/cluster", authenticate, clusterDocuments);

// Get categories for all documents
// GET /api/classification/categories
router.get("/categories", authenticate, getCategories);

// Manually override document category
// PUT /api/classification/override
// Body: { documentId: string, category: string }
router.put("/override", authenticate, overrideCategory);

export default router;
