import taxonomyService from "../services/taxonomyService.js";
import classificationService from "../services/classificationService.js";

/**
 * Get user's taxonomy
 * GET /api/taxonomy
 */
export async function getTaxonomy(req, res) {
    try {
        const userId = req.user.id;

        console.log(`📋 Getting taxonomy for user ${userId}`);

        const taxonomy = await taxonomyService.getUserTaxonomy(userId);

        res.json({
            success: true,
            taxonomy: {
                categories: taxonomy.categories,
                isDefault: taxonomy.isDefault,
                createdAt: taxonomy.createdAt,
                updatedAt: taxonomy.updatedAt,
            },
        });
    } catch (error) {
        console.error('Error getting taxonomy:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get taxonomy',
            error: error.message,
        });
    }
}

/**
 * Create or update entire taxonomy
 * POST /api/taxonomy
 * Body: { categories: [...] }
 */
export async function createOrUpdateTaxonomy(req, res) {
    try {
        const userId = req.user.id;
        const { categories } = req.body;

        if (!categories || !Array.isArray(categories)) {
            return res.status(400).json({
                success: false,
                message: 'Categories array is required',
            });
        }

        console.log(`💾 Creating/updating taxonomy for user ${userId} with ${categories.length} categories`);

        const taxonomy = await taxonomyService.createOrUpdateTaxonomy(userId, categories);

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: 'Taxonomy saved successfully',
            taxonomy: {
                categories: taxonomy.categories,
                isDefault: taxonomy.isDefault,
                createdAt: taxonomy.createdAt,
                updatedAt: taxonomy.updatedAt,
            },
        });
    } catch (error) {
        console.error('Error creating/updating taxonomy:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save taxonomy',
            error: error.message,
        });
    }
}

/**
 * Add a new category
 * POST /api/taxonomy/category
 * Body: { name, description, keywords, color }
 */
export async function addCategory(req, res) {
    try {
        const userId = req.user.id;
        const { name, description, keywords, color } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Category name is required',
            });
        }

        console.log(`➕ Adding category "${name}" for user ${userId}`);

        const result = await taxonomyService.addCategory(userId, {
            name,
            description,
            keywords,
            color,
        });

        if (!result.success) {
            return res.status(400).json(result);
        }

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: 'Category added successfully',
            category: result.category,
        });
    } catch (error) {
        console.error('Error adding category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add category',
            error: error.message,
        });
    }
}

/**
 * Update an existing category
 * PUT /api/taxonomy/category/:categoryId
 * Body: { name, description, keywords, color }
 */
export async function updateCategory(req, res) {
    try {
        const userId = req.user.id;
        const { categoryId } = req.params;
        const updates = req.body;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: 'Category ID is required',
            });
        }

        console.log(`✏️  Updating category ${categoryId} for user ${userId}`);

        const result = await taxonomyService.updateCategory(userId, categoryId, updates);

        if (!result.success) {
            return res.status(404).json(result);
        }

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: 'Category updated successfully',
            category: result.category,
        });
    } catch (error) {
        console.error('Error updating category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update category',
            error: error.message,
        });
    }
}

/**
 * Create or update a category (legacy)
 * POST /api/taxonomy/category
 * Body: { id, name, description, keywords, color }
 */
export async function saveCategory(req, res) {
    try {
        const userId = req.user.id;
        const { id, name, description, keywords, color } = req.body;

        // Validate required fields
        if (!id || !name) {
            return res.status(400).json({
                success: false,
                message: 'Category id and name are required',
            });
        }

        console.log(`💾 Saving category "${name}" for user ${userId}`);

        const taxonomy = await taxonomyService.saveCategory(userId, {
            id,
            name,
            description,
            keywords,
            color,
        });

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: 'Category saved successfully',
            taxonomy: {
                categories: taxonomy.categories,
                isDefault: taxonomy.isDefault,
            },
        });
    } catch (error) {
        console.error('Error saving category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save category',
            error: error.message,
        });
    }
}

/**
 * Delete a category
 * DELETE /api/taxonomy/category/:categoryId
 */
export async function deleteCategory(req, res) {
    try {
        const userId = req.user.id;
        const { categoryId } = req.params;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: 'Category ID is required',
            });
        }

        console.log(`🗑️  Deleting category ${categoryId} for user ${userId}`);

        const result = await taxonomyService.deleteCategory(userId, categoryId);

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: `Category "${result.deletedCategory}" deleted successfully`,
            reassignedCount: result.reassignedCount,
        });
    } catch (error) {
        console.error('Error deleting category:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete category',
            error: error.message,
        });
    }
}

/**
 * Reset taxonomy to default
 * POST /api/taxonomy/reset
 */
export async function resetTaxonomy(req, res) {
    try {
        const userId = req.user.id;

        console.log(`🔄 Resetting taxonomy to default for user ${userId}`);

        const taxonomy = await taxonomyService.resetToDefault(userId);

        // Clear category embedding cache since taxonomy changed
        classificationService.clearCache(userId);

        res.json({
            success: true,
            message: 'Taxonomy reset to default successfully',
            taxonomy: {
                categories: taxonomy.categories,
                isDefault: taxonomy.isDefault,
            },
        });
    } catch (error) {
        console.error('Error resetting taxonomy:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reset taxonomy',
            error: error.message,
        });
    }
}
