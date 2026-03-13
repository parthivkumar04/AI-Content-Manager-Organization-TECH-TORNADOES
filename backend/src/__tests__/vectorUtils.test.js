/**
 * Tests for Vector Utility Functions
 */

import { describe, it, expect } from "@jest/globals";
import {
  cosineSimilarity,
  normalizeVector,
  dotProduct,
  vectorMagnitude,
} from "../utils/vectorUtils.js";

describe("Vector Utilities", () => {
  describe("dotProduct", () => {
    it("should calculate dot product of two vectors", () => {
      const vec1 = [1, 2, 3];
      const vec2 = [4, 5, 6];
      
      const result = dotProduct(vec1, vec2);
      
      // 1*4 + 2*5 + 3*6 = 4 + 10 + 18 = 32
      expect(result).toBe(32);
    });

    it("should handle empty vectors", () => {
      const vec1 = [];
      const vec2 = [];
      
      const result = dotProduct(vec1, vec2);
      
      expect(result).toBe(0);
    });

    it("should handle zero vectors", () => {
      const vec1 = [0, 0, 0];
      const vec2 = [1, 2, 3];
      
      const result = dotProduct(vec1, vec2);
      
      expect(result).toBe(0);
    });
  });

  describe("vectorMagnitude", () => {
    it("should calculate vector magnitude", () => {
      const vec = [3, 4];
      
      const result = vectorMagnitude(vec);
      
      // sqrt(3^2 + 4^2) = sqrt(9 + 16) = sqrt(25) = 5
      expect(result).toBe(5);
    });

    it("should handle unit vectors", () => {
      const vec = [1, 0, 0];
      
      const result = vectorMagnitude(vec);
      
      expect(result).toBe(1);
    });

    it("should handle zero vector", () => {
      const vec = [0, 0, 0];
      
      const result = vectorMagnitude(vec);
      
      expect(result).toBe(0);
    });
  });

  describe("normalizeVector", () => {
    it("should normalize a vector", () => {
      const vec = [3, 4];
      
      const result = normalizeVector(vec);
      
      // Magnitude is 5, so normalized: [3/5, 4/5] = [0.6, 0.8]
      expect(result[0]).toBeCloseTo(0.6);
      expect(result[1]).toBeCloseTo(0.8);
    });

    it("should return zero vector for zero input", () => {
      const vec = [0, 0, 0];
      
      const result = normalizeVector(vec);
      
      expect(result).toEqual([0, 0, 0]);
    });

    it("should handle already normalized vectors", () => {
      const vec = [1, 0, 0];
      
      const result = normalizeVector(vec);
      
      expect(result).toEqual([1, 0, 0]);
    });
  });

  describe("cosineSimilarity", () => {
    it("should calculate cosine similarity between identical vectors", () => {
      const vec1 = [1, 2, 3];
      const vec2 = [1, 2, 3];
      
      const result = cosineSimilarity(vec1, vec2);
      
      // Identical vectors should have similarity of 1
      expect(result).toBeCloseTo(1);
    });

    it("should calculate cosine similarity between orthogonal vectors", () => {
      const vec1 = [1, 0];
      const vec2 = [0, 1];
      
      const result = cosineSimilarity(vec1, vec2);
      
      // Orthogonal vectors should have similarity of 0
      expect(result).toBeCloseTo(0);
    });

    it("should calculate cosine similarity between opposite vectors", () => {
      const vec1 = [1, 2, 3];
      const vec2 = [-1, -2, -3];
      
      const result = cosineSimilarity(vec1, vec2);
      
      // Opposite vectors should have similarity of -1
      expect(result).toBeCloseTo(-1);
    });

    it("should handle zero vectors", () => {
      const vec1 = [0, 0, 0];
      const vec2 = [1, 2, 3];
      
      const result = cosineSimilarity(vec1, vec2);
      
      // Zero vector should return 0
      expect(result).toBe(0);
    });

    it("should handle vectors with different magnitudes", () => {
      const vec1 = [1, 2];
      const vec2 = [2, 4];
      
      const result = cosineSimilarity(vec1, vec2);
      
      // Parallel vectors should have similarity of 1
      expect(result).toBeCloseTo(1);
    });
  });
});
