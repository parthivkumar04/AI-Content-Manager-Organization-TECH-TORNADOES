/**
 * Utility functions for vector operations in semantic search
 */

/**
 * Calculate dot product of two vectors
 * 
 * @param {number[]} vecA - First vector
 * @param {number[]} vecB - Second vector
 * @returns {number} Dot product
 */
export function dotProduct(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) {
    throw new Error("Vectors must be of equal length");
  }

  let product = 0;
  for (let i = 0; i < vecA.length; i++) {
    product += vecA[i] * vecB[i];
  }
  return product;
}

/**
 * Calculate magnitude (length) of a vector
 * 
 * @param {number[]} vec - Vector
 * @returns {number} Magnitude of the vector
 */
export function vectorMagnitude(vec) {
  if (!vec || vec.length === 0) {
    return 0;
  }

  let sumSquares = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSquares += vec[i] * vec[i];
  }
  return Math.sqrt(sumSquares);
}

/**
 * Calculate cosine similarity between two vectors
 * Returns a value between -1 and 1, where 1 means identical vectors
 * 
 * @param {number[]} vecA - First vector
 * @param {number[]} vecB - Second vector
 * @returns {number} Cosine similarity score
 */
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) {
    throw new Error("Vectors must be of equal length");
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}

/**
 * Calculate Euclidean distance between two vectors
 * Lower values indicate more similar vectors
 * 
 * @param {number[]} vecA - First vector
 * @param {number[]} vecB - Second vector
 * @returns {number} Euclidean distance
 */
export function euclideanDistance(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) {
    throw new Error("Vectors must be of equal length");
  }

  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    const diff = vecA[i] - vecB[i];
    sum += diff * diff;
  }

  return Math.sqrt(sum);
}

/**
 * Normalize a vector to unit length
 * 
 * @param {number[]} vec - Vector to normalize
 * @returns {number[]} Normalized vector
 */
export function normalizeVector(vec) {
  const norm = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
  
  if (norm === 0) {
    return vec;
  }

  return vec.map(val => val / norm);
}

/**
 * Find top K most similar vectors using cosine similarity
 * 
 * @param {number[]} queryVector - Query vector
 * @param {Array<{id: string, embedding: number[], metadata: object}>} documents - Documents with embeddings
 * @param {number} topK - Number of top results to return
 * @returns {Array<{id: string, score: number, metadata: object}>} Top K similar documents
 */
export function findTopKSimilar(queryVector, documents, topK = 10) {
  const similarities = documents.map(doc => ({
    id: doc.id,
    score: cosineSimilarity(queryVector, doc.embedding),
    metadata: doc.metadata,
  }));

  // Sort by similarity score in descending order
  similarities.sort((a, b) => b.score - a.score);

  // Return top K results
  return similarities.slice(0, topK);
}
