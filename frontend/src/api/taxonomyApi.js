import apiClient from "./apiClient.jsx";

/**
 * API client for taxonomy management operations
 */

const BASE_URL = "/api/taxonomy";

/**
 * Get user's taxonomy
 * @returns {Promise<object>} Response with taxonomy data
 */
export async function getTaxonomy() {
    try {
        const response = await apiClient.get(`${BASE_URL}`);
        return response.data;
    } catch (error) {
        console.error("Error getting taxonomy:", error);
        throw error.response?.data || error;
    }
}

/**
 * Create or update a category
 * @param {object} category - Category data
 * @param {string} category.id - Category ID
 * @param {string} category.name - Category name
 * @param {string} category.description - Category description (optional)
 * @param {string[]} category.keywords - Category keywords (optional)
 * @param {string} category.color - Category color hex code (optional)
 * @returns {Promise<object>} Response with updated taxonomy
 */
export async function saveCategory(category) {
    try {
        const response = await apiClient.post(`${BASE_URL}/category`, category);
        return response.data;
    } catch (error) {
        console.error("Error saving category:", error);
        throw error.response?.data || error;
    }
}

/**
 * Delete a category
 * @param {string} categoryId - Category ID to delete
 * @returns {Promise<object>} Response with deletion result
 */
export async function deleteCategory(categoryId) {
    try {
        const response = await apiClient.delete(`${BASE_URL}/category/${categoryId}`);
        return response.data;
    } catch (error) {
        console.error("Error deleting category:", error);
        throw error.response?.data || error;
    }
}

/**
 * Reset taxonomy to default
 * @returns {Promise<object>} Response with default taxonomy
 */
export async function resetTaxonomy() {
    try {
        const response = await apiClient.post(`${BASE_URL}/reset`);
        return response.data;
    } catch (error) {
        console.error("Error resetting taxonomy:", error);
        throw error.response?.data || error;
    }
}
