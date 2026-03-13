import express from "express";
import {
    getTaxonomy,
    createOrUpdateTaxonomy,
    addCategory,
    updateCategory,
    saveCategory,
    deleteCategory,
    resetTaxonomy,
} from "../controllers/taxonomyController.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

/**
 * All taxonomy routes require authentication
 * Users can only access and modify their own taxonomies
 */

// Get user's taxonomy
// GET /api/taxonomy
router.get("/", authenticate, getTaxonomy);

// Create or update entire taxonomy
// POST /api/taxonomy
// Body: { categories: [...] }
router.post("/", authenticate, createOrUpdateTaxonomy);

// Add a new category
// POST /api/taxonomy/category
// Body: { name: string, description?: string, keywords?: string[], color?: string }
router.post("/category", authenticate, addCategory);

// Update an existing category
// PUT /api/taxonomy/category/:categoryId
// Body: { name?: string, description?: string, keywords?: string[], color?: string }
router.put("/category/:categoryId", authenticate, updateCategory);

// Create or update a category (legacy - for backward compatibility)
// POST /api/taxonomy/category/save
// Body: { id: string, name: string, description?: string, keywords?: string[], color?: string }
router.post("/category/save", authenticate, saveCategory);

// Delete a category
// DELETE /api/taxonomy/category/:categoryId
router.delete("/category/:categoryId", authenticate, deleteCategory);

// Reset taxonomy to default
// POST /api/taxonomy/reset
router.post("/reset", authenticate, resetTaxonomy);

export default router;
