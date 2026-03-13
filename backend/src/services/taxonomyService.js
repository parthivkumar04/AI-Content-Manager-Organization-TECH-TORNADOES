import Taxonomy from "../models/taxonomySchema.js";
import Document from "../models/documentSchema.js";

/**
 * TaxonomyService
 * Manages user-defined category taxonomies for document classification
 */
class TaxonomyService {
    /**
     * Get default taxonomy structure with 8 predefined categories
     * @returns {Object} Default taxonomy with categories
     */
    getDefaultTaxonomy() {
        return {
            categories: [
                {
                    id: 'business',
                    name: 'Business',
                    description: 'Business documents, reports, proposals, meeting notes',
                    keywords: ['business', 'report', 'proposal', 'meeting', 'strategy', 'plan', 'corporate'],
                    color: '#3b82f6', // Blue
                },
                {
                    id: 'technical',
                    name: 'Technical',
                    description: 'Technical documentation, code, specifications, API docs',
                    keywords: ['code', 'technical', 'api', 'documentation', 'programming', 'software', 'development'],
                    color: '#8b5cf6', // Purple
                },
                {
                    id: 'financial',
                    name: 'Financial',
                    description: 'Financial documents, invoices, budgets, expense reports',
                    keywords: ['financial', 'invoice', 'budget', 'expense', 'payment', 'accounting', 'revenue'],
                    color: '#10b981', // Green
                },
                {
                    id: 'educational',
                    name: 'Educational',
                    description: 'Educational materials, tutorials, courses, learning resources',
                    keywords: ['tutorial', 'course', 'learning', 'education', 'training', 'guide', 'lesson'],
                    color: '#f59e0b', // Orange
                },
                {
                    id: 'personal',
                    name: 'Personal',
                    description: 'Personal documents, notes, diaries, private files',
                    keywords: ['personal', 'note', 'diary', 'private', 'journal', 'memo'],
                    color: '#ec4899', // Pink
                },
                {
                    id: 'legal',
                    name: 'Legal',
                    description: 'Legal documents, contracts, agreements, terms of service',
                    keywords: ['legal', 'contract', 'agreement', 'terms', 'policy', 'compliance', 'law'],
                    color: '#ef4444', // Red
                },
                {
                    id: 'marketing',
                    name: 'Marketing',
                    description: 'Marketing materials, campaigns, content, social media',
                    keywords: ['marketing', 'campaign', 'content', 'social', 'advertising', 'promotion', 'brand'],
                    color: '#06b6d4', // Cyan
                },
                {
                    id: 'research',
                    name: 'Research',
                    description: 'Research papers, studies, analysis, academic work',
                    keywords: ['research', 'study', 'analysis', 'paper', 'academic', 'science', 'investigation'],
                    color: '#6366f1', // Indigo
                },
            ],
        };
    }

    /**
     * Get user's taxonomy or create default if doesn't exist
     * @param {string} userId - User ID
     * @returns {Promise<Object>} User's taxonomy
     */
    async getUserTaxonomy(userId) {
        try {
            let taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                // Create default taxonomy for new user
                const defaultTaxonomy = this.getDefaultTaxonomy();
                taxonomy = await Taxonomy.create({
                    userId,
                    categories: defaultTaxonomy.categories,
                    isDefault: true,
                });
                console.log(`Created default taxonomy for user ${userId}`);
            }

            return taxonomy;
        } catch (error) {
            console.error(`Error getting taxonomy for user ${userId}:`, error);
            throw error;
        }
    }

    /**
     * Create or update entire taxonomy for user
     * @param {string} userId - User ID
     * @param {Array} categories - Array of category objects
     * @returns {Promise<Object>} Created/updated taxonomy
     */
    async createOrUpdateTaxonomy(userId, categories) {
        try {
            let taxonomy = await Taxonomy.findOne({ userId });

            if (taxonomy) {
                // Update existing taxonomy
                taxonomy.categories = categories.map((cat, index) => ({
                    id: cat.id || `cat_${Date.now()}_${index}`,
                    name: cat.name.trim(),
                    description: cat.description || '',
                    keywords: cat.keywords || [],
                    color: cat.color || '#3b82f6'
                }));
                await taxonomy.save();
            } else {
                // Create new taxonomy
                taxonomy = await Taxonomy.create({
                    userId,
                    categories: categories.map((cat, index) => ({
                        id: cat.id || `cat_${Date.now()}_${index}`,
                        name: cat.name.trim(),
                        description: cat.description || '',
                        keywords: cat.keywords || [],
                        color: cat.color || '#3b82f6'
                    }))
                });
            }

            // Return plain object to avoid Mongoose document issues
            return taxonomy.toObject ? taxonomy.toObject() : taxonomy;
        } catch (error) {
            console.error(`Error creating/updating taxonomy for user ${userId}:`, error);
            throw error;
        }
    }

    /**
     * Add a new category to user's taxonomy
     * @param {string} userId - User ID
     * @param {Object} category - Category object with name, description, keywords
     * @returns {Promise<Object>} Result with success status and category
     */
    async addCategory(userId, category) {
        try {
            const taxonomy = await this.getUserTaxonomy(userId);

            // Check for duplicate names
            const exists = taxonomy.categories.find(c =>
                c.name.toLowerCase() === category.name.trim().toLowerCase()
            );

            if (exists) {
                return {
                    success: false,
                    message: `Category "${category.name}" already exists`
                };
            }

            const newCategory = {
                id: `cat_${Date.now()}`,
                name: category.name.trim(),
                description: category.description || '',
                keywords: category.keywords || [],
                color: category.color || '#3b82f6'
            };

            taxonomy.categories.push(newCategory);
            await taxonomy.save();

            return {
                success: true,
                category: newCategory
            };
        } catch (error) {
            console.error(`Error adding category for user ${userId}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    /**
     * Update an existing category
     * @param {string} userId - User ID
     * @param {string} categoryId - Category ID
     * @param {Object} updates - Updates to apply
     * @returns {Promise<Object>} Result with success status and updated category
     */
    async updateCategory(userId, categoryId, updates) {
        try {
            const taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                return {
                    success: false,
                    message: 'Taxonomy not found'
                };
            }

            const category = taxonomy.categories.find(c => c.id === categoryId);

            if (!category) {
                return {
                    success: false,
                    message: 'Category not found'
                };
            }

            // Apply updates
            if (updates.name) {category.name = updates.name.trim();}
            if (updates.description !== undefined) {category.description = updates.description;}
            if (updates.keywords) {category.keywords = updates.keywords;}
            if (updates.color) {category.color = updates.color;}

            await taxonomy.save();

            return {
                success: true,
                category
            };
        } catch (error) {
            console.error(`Error updating category ${categoryId} for user ${userId}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    /**
     * Create or update a category in user's taxonomy
     * @param {string} userId - User ID
     * @param {Object} category - Category data (id, name, description, keywords, color)
     * @returns {Promise<Object>} Updated taxonomy
     */
    async saveCategory(userId, category) {
        try {
            const { id, name, description, keywords, color } = category;

            // Validate required fields
            if (!id || !name) {
                throw new Error('Category id and name are required');
            }

            let taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                // Create new taxonomy with this category
                taxonomy = await Taxonomy.create({
                    userId,
                    categories: [{
                        id,
                        name,
                        description: description || '',
                        keywords: keywords || [],
                        color: color || '#3b82f6',
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    }],
                    isDefault: false,
                });
            } else {
                // Check if category exists
                const existingIndex = taxonomy.categories.findIndex(c => c.id === id);

                if (existingIndex >= 0) {
                    // Update existing category
                    taxonomy.categories[existingIndex] = {
                        ...taxonomy.categories[existingIndex].toObject(),
                        name,
                        description: description || taxonomy.categories[existingIndex].description,
                        keywords: keywords || taxonomy.categories[existingIndex].keywords,
                        color: color || taxonomy.categories[existingIndex].color,
                        updatedAt: new Date(),
                    };

                    // If category name changed, update all documents with this category
                    if (taxonomy.categories[existingIndex].name !== name) {
                        const oldName = taxonomy.categories[existingIndex].name;
                        await Document.updateMany(
                            { userId, category: oldName },
                            { $set: { category: name } }
                        );
                        console.log(`Updated category name from "${oldName}" to "${name}" for user ${userId}`);
                    }
                } else {
                    // Add new category
                    taxonomy.categories.push({
                        id,
                        name,
                        description: description || '',
                        keywords: keywords || [],
                        color: color || '#3b82f6',
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    });
                }

                taxonomy.isDefault = false;
                await taxonomy.save();
            }

            console.log(`Saved category "${name}" for user ${userId}`);
            return taxonomy;
        } catch (error) {
            console.error(`Error saving category for user ${userId}:`, error);
            throw error;
        }
    }

    /**
     * Delete a category and reassign documents to "Uncategorized"
     * @param {string} userId - User ID
     * @param {string} categoryId - Category ID to delete
     * @returns {Promise<Object>} Result with reassignment count
     */
    async deleteCategory(userId, categoryId) {
        try {
            const taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                return {
                    success: false,
                    message: 'Taxonomy not found'
                };
            }

            const categoryIndex = taxonomy.categories.findIndex(c => c.id === categoryId);

            if (categoryIndex < 0) {
                return {
                    success: false,
                    message: 'Category not found'
                };
            }

            const categoryName = taxonomy.categories[categoryIndex].name;

            // Reassign all documents in this category to "Uncategorized"
            const result = await Document.updateMany(
                { userId, category: categoryName },
                {
                    $set: {
                        category: 'Uncategorized',
                        'classificationMetadata.isUserVerified': false
                    }
                }
            );

            // Remove category from taxonomy
            taxonomy.categories.splice(categoryIndex, 1);
            await taxonomy.save();

            console.log(`Deleted category "${categoryName}" and reassigned ${result.modifiedCount} documents for user ${userId}`);

            return {
                success: true,
                deletedCategory: categoryName,
                reassignedCount: result.modifiedCount,
            };
        } catch (error) {
            console.error(`Error deleting category for user ${userId}:`, error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    /**
     * Reset user's taxonomy to default
     * @param {string} userId - User ID
     * @returns {Promise<Object>} Reset taxonomy
     */
    async resetToDefault(userId) {
        try {
            const defaultTaxonomy = this.getDefaultTaxonomy();

            let taxonomy = await Taxonomy.findOne({ userId });

            if (taxonomy) {
                taxonomy.categories = defaultTaxonomy.categories;
                taxonomy.isDefault = true;
                await taxonomy.save();
            } else {
                taxonomy = await Taxonomy.create({
                    userId,
                    categories: defaultTaxonomy.categories,
                    isDefault: true,
                });
            }

            console.log(`Reset taxonomy to default for user ${userId}`);
            return taxonomy;
        } catch (error) {
            console.error(`Error resetting taxonomy for user ${userId}:`, error);
            throw error;
        }
    }

    /**
     * Get category by ID from user's taxonomy
     * @param {string} userId - User ID
     * @param {string} categoryId - Category ID
     * @returns {Promise<Object|null>} Category object or null
     */
    async getCategoryById(userId, categoryId) {
        try {
            const taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                return null;
            }

            return taxonomy.categories.find(c => c.id === categoryId) || null;
        } catch (error) {
            console.error(`Error getting category ${categoryId} for user ${userId}:`, error);
            throw error;
        }
    }

    /**
     * Get category by name from user's taxonomy
     * @param {string} userId - User ID
     * @param {string} categoryName - Category name
     * @returns {Promise<Object|null>} Category object or null
     */
    async getCategoryByName(userId, categoryName) {
        try {
            const taxonomy = await Taxonomy.findOne({ userId });

            if (!taxonomy) {
                return null;
            }

            return taxonomy.categories.find(c => c.name === categoryName) || null;
        } catch (error) {
            console.error(`Error getting category "${categoryName}" for user ${userId}:`, error);
            throw error;
        }
    }
}

export default new TaxonomyService();
