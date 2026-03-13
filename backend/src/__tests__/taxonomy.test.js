import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Taxonomy from "../models/taxonomySchema.js";
import taxonomyService from "../services/taxonomyService.js";
import dotenv from "dotenv";

dotenv.config();

// Set default test environment variables
if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = "test-secret-key-for-jest";
}
if (!process.env.JWT_EXPIRES_IN) {
    process.env.JWT_EXPIRES_IN = "7d";
}

const TEST_DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/test-taxonomy-db";

describe("Taxonomy Management Tests", () => {
    let testUser;
    let authToken;

    beforeAll(async () => {
        // Connect to test database
        await mongoose.connect(TEST_DB_URI);
    });

    afterAll(async () => {
        // Clean up test database
        await User.deleteMany({});
        await Taxonomy.deleteMany({});
        
        // Close mongoose connection properly
        await mongoose.disconnect();
        
        // Wait for any pending operations to complete
        await new Promise(resolve => setTimeout(resolve, 100));
    });

    beforeEach(async () => {
        // Clear collections before each test
        await User.deleteMany({});
        await Taxonomy.deleteMany({});

        // Create test user
        const signupResponse = await request(app)
            .post("/api/auth/signup")
            .send({
                username: "taxonomyuser",
                password: "password123"
            });

        testUser = signupResponse.body.user;

        // Login to get token
        const loginResponse = await request(app)
            .post("/api/auth/login")
            .send({
                username: "taxonomyuser",
                password: "password123"
            });

        authToken = loginResponse.body.token;
    });

    describe("Taxonomy Service", () => {
        it("should create a new taxonomy for user", async () => {
            const categories = [
                {
                    name: "Technology",
                    description: "Tech documents",
                    keywords: ["software", "code"]
                }
            ];

            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, categories);

            expect(taxonomy).toBeDefined();
            expect(taxonomy.userId.toString()).toBe(testUser.id);
            expect(taxonomy.categories.length).toBe(1);
            expect(taxonomy.categories[0].name).toBe("Technology");
        });

        it("should update existing taxonomy", async () => {
            // Create initial taxonomy
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Category1", description: "First", keywords: [] }
            ]);

            // Update taxonomy
            const updated = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Category1", description: "Updated", keywords: ["new"] },
                { name: "Category2", description: "Second", keywords: [] }
            ]);

            expect(updated.categories.length).toBe(2);
            expect(updated.categories[0].description).toBe("Updated");
        });

        it("should get user taxonomy", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Test", description: "Test category", keywords: [] }
            ]);

            const taxonomy = await taxonomyService.getUserTaxonomy(testUser.id);

            expect(taxonomy).toBeDefined();
            expect(taxonomy.categories.length).toBe(1);
        });

        it("should add a category to taxonomy", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, []);

            const result = await taxonomyService.addCategory(testUser.id, {
                name: "NewCategory",
                description: "New category",
                keywords: ["test"]
            });

            expect(result.success).toBe(true);
            expect(result.category.name).toBe("NewCategory");
        });

        it("should update a category", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "OldName", description: "Old", keywords: [] }
            ]);

            const categoryId = taxonomy.categories[0].id;

            const result = await taxonomyService.updateCategory(testUser.id, categoryId, {
                name: "NewName",
                description: "Updated description"
            });

            expect(result.success).toBe(true);
            expect(result.category.name).toBe("NewName");
            expect(result.category.description).toBe("Updated description");
        });

        it("should delete a category", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "ToDelete", description: "Will be deleted", keywords: [] }
            ]);

            const categoryId = taxonomy.categories[0].id;

            const result = await taxonomyService.deleteCategory(testUser.id, categoryId);

            expect(result.success).toBe(true);

            const updated = await taxonomyService.getUserTaxonomy(testUser.id);
            expect(updated.categories.length).toBe(0);
        });

        it("should prevent duplicate category names", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Duplicate", description: "First", keywords: [] }
            ]);

            const result = await taxonomyService.addCategory(testUser.id, {
                name: "Duplicate",
                description: "Second",
                keywords: []
            });

            expect(result.success).toBe(false);
            expect(result.message).toContain("already exists");
        });
    });

    describe("Taxonomy API Endpoints", () => {
        it("GET /api/taxonomy - should get user taxonomy", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Test", description: "Test category", keywords: [] }
            ]);

            const response = await request(app)
                .get("/api/taxonomy")
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.taxonomy).toBeDefined();
            expect(response.body.taxonomy.categories.length).toBe(1);
        });

        it("POST /api/taxonomy - should create/update taxonomy", async () => {
            const response = await request(app)
                .post("/api/taxonomy")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    categories: [
                        {
                            name: "Technology",
                            description: "Tech docs",
                            keywords: ["software", "code"]
                        }
                    ]
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.taxonomy.categories.length).toBe(1);
        });

        it("POST /api/taxonomy/category - should add a category", async () => {
            // Create initial taxonomy
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, []);

            const response = await request(app)
                .post("/api/taxonomy/category")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    name: "NewCategory",
                    description: "New category",
                    keywords: ["test"]
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.category.name).toBe("NewCategory");
        });

        it("PUT /api/taxonomy/category/:categoryId - should update a category", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "OldName", description: "Old", keywords: [] }
            ]);

            const categoryId = taxonomy.categories[0].id;

            const response = await request(app)
                .put(`/api/taxonomy/category/${categoryId}`)
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    name: "UpdatedName",
                    description: "Updated"
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.category.name).toBe("UpdatedName");
        });

        it("DELETE /api/taxonomy/category/:categoryId - should delete a category", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "ToDelete", description: "Will be deleted", keywords: [] }
            ]);

            const categoryId = taxonomy.categories[0].id;

            const response = await request(app)
                .delete(`/api/taxonomy/category/${categoryId}`)
                .set("Authorization", `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
        });

        it("should require authentication for taxonomy endpoints", async () => {
            const response = await request(app)
                .get("/api/taxonomy");

            expect(response.status).toBe(401);
        });

        it("should validate category data", async () => {
            const response = await request(app)
                .post("/api/taxonomy/category")
                .set("Authorization", `Bearer ${authToken}`)
                .send({
                    // Missing required name field
                    description: "Invalid"
                });

            expect(response.status).toBe(400);
        });
    });

    describe("Edge Cases", () => {
        it("should handle empty categories array", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, []);

            expect(taxonomy).toBeDefined();
            expect(taxonomy.categories.length).toBe(0);
        });

        it("should handle category with empty keywords", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "Test", description: "Test", keywords: [] }
            ]);

            expect(taxonomy.categories[0].keywords).toEqual([]);
        });

        it("should handle updating non-existent category", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, []);

            const fakeId = new mongoose.Types.ObjectId();
            const result = await taxonomyService.updateCategory(testUser.id, fakeId.toString(), {
                name: "Test"
            });

            expect(result.success).toBe(false);
        });

        it("should handle deleting non-existent category", async () => {
            await taxonomyService.createOrUpdateTaxonomy(testUser.id, []);

            const fakeId = new mongoose.Types.ObjectId();
            const result = await taxonomyService.deleteCategory(testUser.id, fakeId.toString());

            expect(result.success).toBe(false);
        });

        it("should trim whitespace from category names", async () => {
            const taxonomy = await taxonomyService.createOrUpdateTaxonomy(testUser.id, [
                { name: "  Trimmed  ", description: "Test", keywords: [] }
            ]);

            expect(taxonomy.categories[0].name).toBe("Trimmed");
        });
    });
});
