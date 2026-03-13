import apiClient from "./apiClient";

/**
 * API client for semantic search operations
 */

const BASE_URL = "/api/semantic-search";

/**
 * Generate embeddings for documents
 * @param {string[]} documentIds - Optional array of document IDs
 * @param {Array} localFiles - Optional array of local file data
 * @param {string} sourceFolderId - Optional source folder identifier
 * @param {boolean} clearOldEmbeddings - Whether to clear old embeddings first
 * @returns {Promise<object>} Response with generation results
 */
export async function generateEmbeddings(documentIds = null, localFiles = null, sourceFolderId = null, clearOldEmbeddings = false) {
  try {
    const response = await apiClient.post(`${BASE_URL}/generate-embeddings`, {
      documentIds,
      localFiles, // Send local files data if provided
      sourceFolderId, // Track which folder these files came from
      clearOldEmbeddings, // Clear old embeddings before indexing
    });
    return response.data;
  } catch (error) {
    console.error("Error generating embeddings:", error);
    throw error.response?.data || error;
  }
}

/**
 * Perform semantic search
 * @param {object} params - Search parameters
 * @param {string} params.query - Search query
 * @param {number} params.topK - Number of results to return
 * @param {object} params.filters - Filter options
 * @param {string} params.sourceFolderId - Optional source folder filter
 * @returns {Promise<object>} Search results
 */
export async function performSemanticSearch({ query, topK = 10, filters = {}, sourceFolderId = null }) {
  try {
    const response = await apiClient.post(`${BASE_URL}/query`, {
      query,
      topK,
      filters,
      sourceFolderId, // Filter by source folder
    });
    return response.data;
  } catch (error) {
    console.error("Error performing semantic search:", error);
    throw error.response?.data || error;
  }
}

/**
 * Get indexing status
 * @param {string} sourceFolderId - Optional source folder filter
 * @returns {Promise<object>} Status information
 */
export async function getSearchStatus(sourceFolderId = null) {
  try {
    const url = sourceFolderId 
      ? `${BASE_URL}/status?sourceFolderId=${sourceFolderId}`
      : `${BASE_URL}/status`;
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error getting search status:", error);
    throw error.response?.data || error;
  }
}

/**
 * Delete embeddings for specific documents
 * @param {string[]} documentIds - Array of document IDs
 * @returns {Promise<object>} Deletion result
 */
export async function deleteEmbeddings(documentIds) {
  try {
    const response = await apiClient.delete(`${BASE_URL}/embeddings`, {
      data: { documentIds },
    });
    return response.data;
  } catch (error) {
    console.error("Error deleting embeddings:", error);
    throw error.response?.data || error;
  }
}

/**
 * Check if source folder has changed and auto-clear if needed
 * @param {string} sourceFolderId - Current source folder ID
 * @param {string} folderPath - Current folder path
 * @param {string} folderName - Current folder name
 * @returns {Promise<object>} Folder change status
 */
export async function checkFolderChange(sourceFolderId, folderPath, folderName) {
  try {
    const response = await apiClient.post(`${BASE_URL}/check-folder-change`, {
      sourceFolderId,
      folderPath,
      folderName,
    });
    return response.data;
  } catch (error) {
    console.error("Error checking folder change:", error);
    throw error.response?.data || error;
  }
}
