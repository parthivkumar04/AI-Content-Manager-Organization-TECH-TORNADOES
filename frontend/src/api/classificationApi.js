import apiClient from "./apiClient.jsx";

/**
 * API client for document classification operations
 */

const BASE_URL = "/api/classification";

/**
 * Classify a single document
 * @param {string} documentId - Document ID or filename
 * @returns {Promise<object>} Classification result with category and confidence
 */
export async function classifyDocument(documentId) {
    try {
        const response = await apiClient.post(`${BASE_URL}/classify`, {
            documentId,
        });
        return response.data;
    } catch (error) {
        console.error("Error classifying document:", error);
        throw error.response?.data || error;
    }
}

/**
 * Classify multiple documents in batch
 * @param {string[]} documentIds - Array of document IDs
 * @returns {Promise<object>} Batch classification results
 */
export async function classifyBatch(documentIds) {
    try {
        const response = await apiClient.post(`${BASE_URL}/classify-batch`, {
            documentIds,
        });
        return response.data;
    } catch (error) {
        console.error("Error in batch classification:", error);
        throw error.response?.data || error;
    }
}

/**
 * Get classification suggestions for a document
 * @param {string} documentId - Document ID or filename
 * @param {number} topK - Number of suggestions to return (default 3)
 * @returns {Promise<object>} Top category suggestions
 */
export async function getSuggestions(documentId, topK = 3) {
    try {
        const response = await apiClient.get(
            `${BASE_URL}/suggestions/${documentId}?topK=${topK}`
        );
        return response.data;
    } catch (error) {
        console.error("Error getting suggestions:", error);
        throw error.response?.data || error;
    }
}

/**
 * Manually override document category
 * @param {string} documentId - Document ID or filename
 * @param {string} category - New category name
 * @returns {Promise<object>} Update result
 */
export async function overrideCategory(documentId, category) {
    try {
        const response = await apiClient.put(`${BASE_URL}/override`, {
            documentId,
            category,
        });
        return response.data;
    } catch (error) {
        console.error("Error overriding category:", error);
        throw error.response?.data || error;
    }
}


/**
 * Cluster documents using unsupervised learning
 * @param {number} similarityThreshold - Similarity threshold (0-1, default 0.35 for better grouping)
 * @returns {Promise<object>} Clustering results with discovered categories
 */
export async function clusterDocuments(similarityThreshold = 0.35) {
    try {
        const response = await apiClient.post(`${BASE_URL}/cluster`, {
            similarityThreshold,
        });
        return response.data;
    } catch (error) {
        console.error("Error clustering documents:", error);
        throw error.response?.data || error;
    }
}


/**
 * Get categories for all documents
 * @returns {Promise<object>} Map of documentId to category
 */
export async function getCategories() {
    try {
        const response = await apiClient.get(`${BASE_URL}/categories`);
        return response.data;
    } catch (error) {
        console.error("Error getting categories:", error);
        throw error.response?.data || error;
    }
}
