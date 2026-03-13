/**
 * @jest-environment jsdom
 */

import {
  calculateHash,
  calculateSimHash,
  hammingDistance,
  findDuplicates,
} from "../utils/duplicate";

describe("duplicate.js utility", () => {
  describe("calculateHash", () => {
    it("should produce the same hash for identical text", () => {
      const text = "Hello, World!";
      const hash1 = calculateHash(text);
      const hash2 = calculateHash(text);

      expect(hash1).toBe(hash2);
      expect(hash1).toBeTruthy();
      expect(typeof hash1).toBe("string");
    });

    it("should produce different hashes for different text", () => {
      const text1 = "Hello, World!";
      const text2 = "Goodbye, World!";
      const hash1 = calculateHash(text1);
      const hash2 = calculateHash(text2);

      expect(hash1).not.toBe(hash2);
    });

    it("should handle empty string", () => {
      const hash = calculateHash("");
      expect(hash).toBeTruthy();
      expect(typeof hash).toBe("string");
    });

    it("should be case sensitive", () => {
      const text1 = "Hello";
      const text2 = "hello";
      const hash1 = calculateHash(text1);
      const hash2 = calculateHash(text2);

      expect(hash1).not.toBe(hash2);
    });

    it("should produce consistent hex string output", () => {
      const text = "Test document content";
      const hash = calculateHash(text);

      // Should be a valid hex string
      expect(hash).toMatch(/^[0-9a-f]+$/);
    });

    it("should handle special characters", () => {
      const text = "Special chars: !@#$%^&*()_+-=[]{}|;:',.<>?/~`";
      const hash = calculateHash(text);

      expect(hash).toBeTruthy();
      expect(typeof hash).toBe("string");
    });

    it("should handle unicode characters", () => {
      const text = "Unicode: 你好世界 🌍 नमस्ते";
      const hash = calculateHash(text);

      expect(hash).toBeTruthy();
      expect(typeof hash).toBe("string");
    });

    it("should produce different hashes for whitespace differences", () => {
      const text1 = "Hello World";
      const text2 = "Hello  World"; // double space
      const hash1 = calculateHash(text1);
      const hash2 = calculateHash(text2);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe("calculateSimHash", () => {
    it("should produce similar hashes for similar texts", () => {
      const text1 = "The quick brown fox jumps over the lazy dog";
      const text2 = "The quick brown fox jumps over a lazy dog";
      
      const simhash1 = calculateSimHash(text1);
      const simhash2 = calculateSimHash(text2);

      // Calculate hamming distance to verify similarity
      const distance = hammingDistance(simhash1, simhash2);
      
      expect(distance).toBeLessThan(10); // Should be quite similar
    });

    it("should produce different hashes for very different texts", () => {
      const text1 = "The quick brown fox jumps over the lazy dog";
      const text2 = "Python programming language is very popular";
      
      const simhash1 = calculateSimHash(text1);
      const simhash2 = calculateSimHash(text2);

      const distance = hammingDistance(simhash1, simhash2);
      
      expect(distance).toBeGreaterThan(10); // Should be quite different
    });

    it("should return a hex string", () => {
      const text = "Sample document for testing";
      const simhash = calculateSimHash(text);

      expect(typeof simhash).toBe("string");
      expect(simhash).toMatch(/^[0-9a-f]+$/);
    });

    it("should handle empty string", () => {
      const simhash = calculateSimHash("");
      
      expect(simhash).toBeTruthy();
      expect(typeof simhash).toBe("string");
    });

    it("should handle null or undefined gracefully", () => {
      const simhash1 = calculateSimHash(null);
      const simhash2 = calculateSimHash(undefined);
      
      expect(simhash1).toBeTruthy();
      expect(simhash2).toBeTruthy();
    });

    it("should be case insensitive (tokenization lowercases)", () => {
      const text1 = "HELLO WORLD";
      const text2 = "hello world";
      
      const simhash1 = calculateSimHash(text1);
      const simhash2 = calculateSimHash(text2);

      expect(simhash1).toBe(simhash2);
    });

    it("should produce same hash for identical text", () => {
      const text = "This is a test document with some content";
      const simhash1 = calculateSimHash(text);
      const simhash2 = calculateSimHash(text);

      expect(simhash1).toBe(simhash2);
    });

    it("should handle text with only short words (filtered out)", () => {
      const text = "a b c d e f g h i j k"; // all single chars
      const simhash = calculateSimHash(text);

      expect(simhash).toBeTruthy();
      expect(typeof simhash).toBe("string");
    });

    it("should handle text with numbers", () => {
      const text = "Document 123 with numbers 456 and text";
      const simhash = calculateSimHash(text);

      expect(simhash).toBeTruthy();
      expect(typeof simhash).toBe("string");
    });

    it("should handle very long text", () => {
      const text = "word ".repeat(10000); // 10000 words
      const simhash = calculateSimHash(text);

      expect(simhash).toBeTruthy();
      expect(typeof simhash).toBe("string");
    });
  });

  describe("hammingDistance", () => {
    it("should return 0 for identical hashes", () => {
      const hash = "abc123def456";
      const distance = hammingDistance(hash, hash);

      expect(distance).toBe(0);
    });

    it("should calculate correct bit differences", () => {
      // 0x0 = 0000, 0x1 = 0001 -> distance = 1
      const hash1 = "0";
      const hash2 = "1";
      const distance = hammingDistance(hash1, hash2);

      expect(distance).toBe(1);
    });

    it("should calculate distance for completely different hashes", () => {
      // 0x0 = all zeros, 0xf = 1111 -> distance = 4
      const hash1 = "0";
      const hash2 = "f";
      const distance = hammingDistance(hash1, hash2);

      expect(distance).toBe(4);
    });

    it("should handle longer hex strings", () => {
      const hash1 = "0000000000000000";
      const hash2 = "ffffffffffffffff";
      const distance = hammingDistance(hash1, hash2);

      expect(distance).toBe(64); // All 64 bits different
    });

    it("should be symmetric (distance(a,b) = distance(b,a))", () => {
      const hash1 = "abc123";
      const hash2 = "def456";
      
      const distance1 = hammingDistance(hash1, hash2);
      const distance2 = hammingDistance(hash2, hash1);

      expect(distance1).toBe(distance2);
    });

    it("should handle hashes of different lengths", () => {
      const hash1 = "ff";
      const hash2 = "ffff";
      
      // Should not throw error
      expect(() => hammingDistance(hash1, hash2)).not.toThrow();
    });

    it("should calculate distance for real simhash values", () => {
      const text1 = "The quick brown fox";
      const text2 = "The quick brown fox";
      
      const simhash1 = calculateSimHash(text1);
      const simhash2 = calculateSimHash(text2);
      
      const distance = hammingDistance(simhash1, simhash2);
      
      expect(distance).toBe(0);
    });

    it("should calculate non-zero distance for different texts", () => {
      const text1 = "The quick brown fox";
      const text2 = "The slow red turtle";
      
      const simhash1 = calculateSimHash(text1);
      const simhash2 = calculateSimHash(text2);
      
      const distance = hammingDistance(simhash1, simhash2);
      
      expect(distance).toBeGreaterThan(0);
    });
  });

  describe("findDuplicates", () => {
    const createMockDoc = (name, text) => ({
      name,
      fingerprint: {
        hash: calculateHash(text),
        simhash: calculateSimHash(text),
      },
    });

    it("should detect exact duplicates (hash match)", () => {
      const text = "This is a test document";
      const doc1 = createMockDoc("doc1.txt", text);
      const doc2 = createMockDoc("doc2.txt", text); // exact duplicate
      const doc3 = createMockDoc("doc3.txt", "Different content");

      const docs = [doc1, doc3];
      const result = findDuplicates(docs, doc2.fingerprint, 3);

      expect(result.exact).toHaveLength(1);
      expect(result.exact[0].name).toBe("doc1.txt");
    });

    it("should detect near duplicates within threshold", () => {
      const text1 = "The quick brown fox jumps over the lazy dog";
      const text2 = "The quick brown fox jumps over a lazy dog"; // very similar
      const text3 = "Completely different content about programming";

      const doc1 = createMockDoc("doc1.txt", text1);
      const doc2 = createMockDoc("doc2.txt", text2);
      const doc3 = createMockDoc("doc3.txt", text3);

      // Calculate actual distance to set appropriate threshold
      const distance = hammingDistance(
        doc1.fingerprint.simhash,
        doc2.fingerprint.simhash
      );

      const docs = [doc2, doc3];
      const result = findDuplicates(docs, doc1.fingerprint, distance + 1);

      expect(result.near.length).toBeGreaterThan(0);
      expect(result.near.some(d => d.name === "doc2.txt")).toBe(true);
    });

    it("should return correct structure with exact and near arrays", () => {
      const doc = createMockDoc("test.txt", "Test content");
      const result = findDuplicates([], doc.fingerprint, 3);

      expect(result).toHaveProperty("exact");
      expect(result).toHaveProperty("near");
      expect(Array.isArray(result.exact)).toBe(true);
      expect(Array.isArray(result.near)).toBe(true);
    });

    it("should handle empty file array", () => {
      const doc = createMockDoc("test.txt", "Test content");
      const result = findDuplicates([], doc.fingerprint, 3);

      expect(result.exact).toHaveLength(0);
      expect(result.near).toHaveLength(0);
    });

    it("should respect threshold parameter", () => {
      const text1 = "The quick brown fox jumps over the lazy dog";
      const text2 = "The quick brown fox jumps over a lazy dog";

      const doc1 = createMockDoc("doc1.txt", text1);
      const doc2 = createMockDoc("doc2.txt", text2);

      // Calculate actual distance
      const distance = hammingDistance(
        doc1.fingerprint.simhash,
        doc2.fingerprint.simhash
      );

      // Test with threshold below distance
      const result1 = findDuplicates([doc2], doc1.fingerprint, distance - 1);
      expect(result1.near).toHaveLength(0);

      // Test with threshold at or above distance
      const result2 = findDuplicates([doc2], doc1.fingerprint, distance);
      expect(result2.near.length).toBeGreaterThan(0);
    });

    it("should not flag files beyond threshold", () => {
      const text1 = "The quick brown fox";
      const text2 = "Python programming language"; // very different

      const doc1 = createMockDoc("doc1.txt", text1);
      const doc2 = createMockDoc("doc2.txt", text2);

      const result = findDuplicates([doc2], doc1.fingerprint, 3);

      expect(result.near).toHaveLength(0);
    });

    it("should not include exact duplicates in near duplicates", () => {
      const text = "Exact same content";
      const doc1 = createMockDoc("doc1.txt", text);
      const doc2 = createMockDoc("doc2.txt", text);

      const result = findDuplicates([doc2], doc1.fingerprint, 10);

      expect(result.exact).toHaveLength(1);
      expect(result.near).toHaveLength(0); // Should not be in near if it's exact
    });

    it("should handle multiple exact duplicates", () => {
      const text = "Duplicate content";
      const doc1 = createMockDoc("doc1.txt", text);
      const doc2 = createMockDoc("doc2.txt", text);
      const doc3 = createMockDoc("doc3.txt", text);

      const docs = [doc2, doc3];
      const result = findDuplicates(docs, doc1.fingerprint, 3);

      expect(result.exact).toHaveLength(2);
    });

    it("should handle multiple near duplicates", () => {
      const text1 = "The quick brown fox jumps";
      const text2 = "The quick brown fox leaps";
      const text3 = "The quick brown fox hops";

      const doc1 = createMockDoc("doc1.txt", text1);
      const doc2 = createMockDoc("doc2.txt", text2);
      const doc3 = createMockDoc("doc3.txt", text3);

      const docs = [doc2, doc3];
      const result = findDuplicates(docs, doc1.fingerprint, 10);

      expect(result.near.length).toBeGreaterThan(0);
    });

    it("should use default threshold of 3 when not specified", () => {
      const text = "Test content";
      const doc = createMockDoc("test.txt", text);
      
      // Should not throw error
      expect(() => findDuplicates([], doc.fingerprint)).not.toThrow();
    });

    it("should handle documents with empty content", () => {
      const doc1 = createMockDoc("empty1.txt", "");
      const doc2 = createMockDoc("empty2.txt", "");

      const result = findDuplicates([doc2], doc1.fingerprint, 3);

      expect(result.exact).toHaveLength(1);
    });

    it("should work with real-world document scenario", () => {
      const originalDoc = "This is a research paper about machine learning and artificial intelligence. It covers various topics including neural networks, deep learning, and natural language processing.";
      
      const slightlyModified = "This is a research paper about machine learning and artificial intelligence. It covers various topics including neural networks, deep learning, and NLP.";
      
      const veryDifferent = "A recipe for chocolate cake: Mix flour, sugar, eggs, and cocoa powder. Bake at 350 degrees for 30 minutes.";

      const doc1 = createMockDoc("original.txt", originalDoc);
      const doc2 = createMockDoc("modified.txt", slightlyModified);
      const doc3 = createMockDoc("recipe.txt", veryDifferent);

      // Calculate distances
      const distanceToModified = hammingDistance(
        doc1.fingerprint.simhash,
        doc2.fingerprint.simhash
      );
      const distanceToRecipe = hammingDistance(
        doc1.fingerprint.simhash,
        doc3.fingerprint.simhash
      );

      const docs = [doc2, doc3];
      const result = findDuplicates(docs, doc1.fingerprint, distanceToModified + 1);

      // Should find the modified version as near duplicate
      expect(result.near.some(d => d.name === "modified.txt")).toBe(true);
      
      // Recipe should be much more different
      expect(distanceToRecipe).toBeGreaterThan(distanceToModified);
      
      // Should not find the recipe as duplicate with this threshold
      expect(result.near.some(d => d.name === "recipe.txt")).toBe(false);
      expect(result.exact.some(d => d.name === "recipe.txt")).toBe(false);
    });
  });
});
