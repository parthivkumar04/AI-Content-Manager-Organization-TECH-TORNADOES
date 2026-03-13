// ============================================
// FILE: src/routes/semanticSearchRoutes.js (MODIFIED)
// Changes: Added new indexDirectory endpoint
// ============================================

import express from "express";
import {
  generateEmbeddings,
  performSearch,
  getStatus,
  deleteEmbeddings,
  indexDirectory,
  checkFolderChange, // NEW: Auto-detect folder changes
} from "../controllers/semanticSearchController.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

/**
 * All semantic search routes require authentication
 * Users can only access their own documents and embeddings
 */

// NEW: Check if source folder has changed
// POST /api/semantic-search/check-folder-change
// Body: { sourceFolderId: string, folderPath: string, folderName: string }
router.post("/check-folder-change", authenticate, checkFolderChange);

// Index entire directory (discovers ALL files)
// POST /api/semantic-search/index-directory
// Body: { directoryPath: string }
router.post("/index-directory", authenticate, indexDirectory);

// Generate embeddings for local files (from frontend)
// POST /api/semantic-search/generate-embeddings
// Body: { localFiles: [{ name, type, textContent, ... }] }
router.post("/generate-embeddings", authenticate, generateEmbeddings);

// Perform semantic search
// POST /api/semantic-search/query
// Body: { query: string, topK: number, filters: object }
router.post("/query", authenticate, performSearch);

// Get indexing status
// GET /api/semantic-search/status
router.get("/status", authenticate, getStatus);

// Delete embeddings
// DELETE /api/semantic-search/embeddings
// Body: { documentIds: [string] }
router.delete("/embeddings", authenticate, deleteEmbeddings);

export default router;
