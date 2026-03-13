import { describe, it, expect, beforeAll, afterAll, beforeEach, jest } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Embedding from "../models/embeddingSchema.js";
import Taxonomy from "../models/taxonomySchema.js";
import classificationService from "../services/classificationService.js";
import clusteringService from "../services/clusteringService.js";
import dotenv from "dotenv";

dotenv.config();

// Set default test environment variables
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = "test-secret-key-for-jest";
}
if (!process.env.JWT_EXPIRES_IN) {
    process.env.JWT_EXPIRES_IN = "7d";
}

const TEST_DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/test-classification-db";

// Increase timeout for classification tests (embedding generation takes time)
jest.setTimeout(30000);

describe("AI Classification Tests", () => {
    let testUser;
    let authToken;
    let testTaxonomy;

    beforeAll(async () => {
        // Connect to test database
        await mongoose.connect(TEST_DB_URI);
    });

    afterAll(async () => {
        // Clean up test database
        await User.deleteMany({});
        await Embedding.deleteMany({});
        await Taxonomy.deleteMany({});
        
        // Close mongoose connection properly
        await mongoose.disconnect();
        
        // Wait for any pending operations to complete
        await new Promise(resolve => setTimeout(resolve, 100));
    });

    beforeEach(async () => {
        // Clear collections before each test
        await User.deleteMany({});
        await Embedding.deleteMany({});
        await Taxonomy.deleteMany({});

        // Create test user
        const signupResponse = await request(app)
            .post("/api/auth/signup")
            .send({
                username: "classifyuser",
                password: "password123"
            });

        testUser = signupResponse.body.user;

        // Login to get token
        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                username: "classifyuser",
                password: "password123"
            });

        authToken = loginResponse.body.token;

        // Create test taxonomy
        const taxonomyDoc = await Taxonomy.create({
            userId: testUser._id || testUser.id,
            categories: [
                {
                    id: "tech",
                    name: "Technology",
                    description: "Technology and software related documents",
                    keywords: ["software", "code", "programming", "computer"]
                },
                {
                    id: "travel",
                    name: "Travel",
                    description: "Travel and tourism documents",
                    keywords: ["travel", "destination", "tour", "vacation"]
                },
                {
                    id: "fitness",
                    name: "Fitness",
                    description: "Health and fitness documents",
                    keywords: ["exercise", "workout", "health", "training"]
                }
            ]
        });
        testTaxonomy = taxonomyDoc.toObject();

        // Create test embeddings
        await Embedding.create([
            {
                documentId: "tech-doc.txt",
                userId: testUser._id || testUser.id,
                embedding: Array(384).fill(0).map((_, i) => i === 0 ? 1 : 0), // Tech-like embedding
                textContent: "This is about software development and programming",
                metadata: {
                    fileName: "tech-doc.txt",
                    fileType: "text/plain"
                }
            },
            {
                documentId: "travel-doc.txt",
                userId: testUser._id || testUser.id,
                embedding: Array(384).fill(0).map((_, i) => i === 1 ? 1 : 0), // Travel-like embedding
                textContent: "This is about travel destinations and tourism",
                metadata: {
                    fileName: "travel-doc.txt",
                    fileType: "text/plain"
                }
            },
            {
                documentId: "fitness-doc.txt",
                userId: testUser._id || testUser.id,
                embedding: Array(384).fill(0).map((_, i) => i === 2 ? 1 : 0), // Fitness-like embedding
                textContent: "This is about exercise and workout routines",
                metadata: {
                    fileName: "fitness-doc.txt",
                    fileType: "text/plain"
                }
            }
        ]);
    });

    describe("Clustering Service", () => {
        beforeEach(async () => {
            // Create similar documents for clustering
            const baseEmbedding = Array(384).fill(0).map(() => Math.random() * 0.1);

            await Embedding.create([
                {
                    documentId: "travel-japan.txt",
                    userId: testUser._id || testUser.id,
                    embedding: baseEmbedding.map(v => v + 0.1),
                    textContent: "Travel guide to Japan with destinations and tours",
                    metadata: { fileName: "travel-japan.txt" }
                },
                {
                    documentId: "travel-italy.txt",
                    userId: testUser._id || testUser.id,
                    embedding: baseEmbedding.map(v => v + 0.12),
                    textContent: "Travel guide to Italy with destinations and tours",
                    metadata: { fileName: "travel-italy.txt" }
                },
                {
                    documentId: "recipe-pasta.txt",
                    userId: testUser._id || testUser.id,
                    embedding: baseEmbedding.map(v => v + 0.5),
                    textContent: "Recipe for cooking pasta with ingredients",
                    metadata: { fileName: "recipe-pasta.txt" }
                }
            ]);
        });

        it("should cluster similar documents together", async () => {
            const result = await clusteringService.clusterDocuments(testUser.id, 0.7);

            expect(result.success).toBe(true);
            expect(Array.isArray(result.clusters)).toBe(true);
            expect(result.clusters.length).toBeGreaterThan(0);
        });

        it("should generate meaningful cluster names", async () => {
            const result = await clusteringService.clusterDocuments(testUser.id, 0.7);

            expect(result.success).toBe(true);
            result.clusters.forEach(cluster => {
                expect(cluster.name).toBeDefined();
                expect(cluster.name.length).toBeGreaterThan(0);
                expect(cluster.count).toBeGreaterThan(0);
            });
        });

        it("should detect travel theme in clusters", async () => {
            const result = await clusteringService.clusterDocuments(testUser.id, 0.5);

            expect(result.success).toBe(true);
            const travelCluster = result.clusters.find(c =>
                c.name.toLowerCase().includes('travel') ||
                c.documents.some(d => d.includes('travel'))
            );

            expect(travelCluster).toBeDefined();
        });

        it("should update embeddings with cluster categories", async () => {
            await clusteringService.clusterDocuments(testUser.id, 0.7);

            const embeddings = await Embedding.find({ userId: testUser.id });

            embeddings.forEach(emb => {
                expect(emb.metadata.category).toBeDefined();
            });
        });
    });

    describe("Theme Detection", () => {
        it("should detect technology theme", () => {
            const keywords = ["software", "programming", "code"];
            const text = "This document discusses software development and programming techniques";

            const theme = clusteringService.detectTheme(keywords, text);

            expect(theme).toBe("Technology");
        });

        it("should detect travel theme", () => {
            const keywords = ["travel", "destination", "tour"];
            const text = "This guide covers travel destinations and tourism activities";

            const theme = clusteringService.detectTheme(keywords, text);

            expect(theme).toBe("Travel & Tourism");
        });

        it("should detect fitness theme", () => {
            const keywords = ["exercise", "workout", "training"];
            const text = "This document covers fitness exercises and workout routines";

            const theme = clusteringService.detectTheme(keywords, text);

            expect(theme).toBe("Fitness & Health");
        });

        it("should detect recipe theme", () => {
            const keywords = ["recipe", "ingredient", "cook"];
            const text = "This recipe includes ingredients for cooking pasta";

            const theme = clusteringService.detectTheme(keywords, text);

            expect(theme).toBe("Recipes & Cooking");
        });

        it("should return null for unknown theme", () => {
            const keywords = ["random", "words", "here"];
            const text = "This is some random text without clear theme";

            const theme = clusteringService.detectTheme(keywords, text);

            expect(theme).toBe(null);
        });
    });

    describe("Edge Cases", () => {
        it("should handle document with no embedding", async () => {
            const result = await classificationService.classifyDocument("nonexistent.txt", testUser.id);

            expect(result.success).toBe(false);
            expect(result.category).toBe("Uncategorized");
        });

        it("should handle clustering with single document", async () => {
            // Delete all but one embedding
            await Embedding.deleteMany({
                userId: testUser.id,
                documentId: { $ne: "tech-doc.txt" }
            });

            const result = await clusteringService.clusterDocuments(testUser.id, 0.7);

            expect(result.success).toBe(true);
            expect(result.clusters.length).toBe(1);
        });

        it("should handle clustering with no documents", async () => {
            // Delete all embeddings
            await Embedding.deleteMany({ userId: testUser.id });

            const result = await clusteringService.clusterDocuments(testUser.id, 0.7);

            expect(result.success).toBe(false);
            expect(result.message).toContain("No embeddings");
        });
    });
});
