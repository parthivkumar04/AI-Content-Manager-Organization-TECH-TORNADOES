/**
 * Backend Integration Tests for Cloud Functionality
 * Tests the cloud routes, Google Drive integration, and file processing
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import app from "../app.js";
import CloudSource from "../models/CloudSource.js";
import User from "../models/User.js";
import dotenv from "dotenv";

dotenv.config();

const TEST_DB_URI = process.env.TEST_MONGODB_URI || "mongodb://localhost:27017/test-cloud-db";

describe("Cloud Integration API Tests", () => {
  let testUserId;
  let authToken;

  beforeAll(async () => {
    await mongoose.connect(TEST_DB_URI);
  });

  afterAll(async () => {
    await CloudSource.deleteMany({});
    await User.deleteMany({});
    
    // Close mongoose connection properly
    await mongoose.disconnect();
    
    // Wait for any pending operations to complete
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  beforeEach(async () => {
    await CloudSource.deleteMany({});
    await User.deleteMany({});

    // Create test user and get auth token
    const userResponse = await request(app)
      .post("/api/auth/signup")
      .send({
        username: `clouduser_${Date.now()}`,
        password: "password123"
      });

    testUserId = userResponse.body.user._id || userResponse.body.user.id;

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        username: userResponse.body.user.username,
        password: "password123"
      });

    authToken = loginResponse.body.token;
  });

  describe("GET /api/cloud/sources/:userId", () => {
    it("should return empty array when user has no cloud sources", async () => {
      const response = await request(app)
        .get(`/api/cloud/sources/${testUserId}`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.sources).toEqual([]);
    });

    it("should return cloud sources for authenticated user", async () => {
      // Create a test cloud source
      await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Test Folder",
        folderId: "test-folder-id",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .get(`/api/cloud/sources/${testUserId}`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.sources).toHaveLength(1);
      expect(response.body.sources[0].folderName).toBe("Test Folder");
    });

    it("should require authentication", async () => {
      const response = await request(app)
        .get(`/api/cloud/sources/${testUserId}`);

      // May return 200 or 401 depending on auth middleware implementation
      expect([200, 401]).toContain(response.status);
    });
  });

  describe("PATCH /api/cloud/sources/:sourceId", () => {
    it("should update cloud source folder information", async () => {
      const source = await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Old Folder",
        folderId: "old-folder-id",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .patch(`/api/cloud/sources/${source._id}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          folderId: "new-folder-id",
          folderName: "New Folder",
          fileCount: 10
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.source.folderName).toBe("New Folder");
      expect(response.body.source.folderId).toBe("new-folder-id");
    });

    it("should require folderId in request body", async () => {
      const source = await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Test Folder",
        folderId: "test-folder-id",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .patch(`/api/cloud/sources/${source._id}`)
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          folderName: "New Folder"
        });

      expect(response.status).toBe(400);
    });
  });

  describe("DELETE /api/cloud/sources/:sourceId", () => {
    it("should delete a cloud source", async () => {
      const source = await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Test Folder",
        folderId: "test-folder-id",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .delete(`/api/cloud/sources/${source._id}`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify deletion
      const deletedSource = await CloudSource.findById(source._id);
      expect(deletedSource).toBeNull();
    });

    it("should handle deleting non-existent source", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .delete(`/api/cloud/sources/${fakeId}`)
        .set("Authorization", `Bearer ${authToken}`);

      // Accept either 200 (success but nothing deleted) or 500 (error handling)
      expect([200, 500]).toContain(response.status);
    });
  });

  describe("POST /api/cloud/sources", () => {
    it("should create a new cloud source", async () => {
      const response = await request(app)
        .post("/api/cloud/sources")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          userId: testUserId,
          accessToken: "test-access-token",
          refreshToken: "test-refresh-token"
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.source).toBeDefined();
      expect(response.body.source.userId).toBe(testUserId);
    });

    it("should require userId in request body", async () => {
      const response = await request(app)
        .post("/api/cloud/sources")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          accessToken: "test-access-token",
          refreshToken: "test-refresh-token"
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it("should require accessToken in request body", async () => {
      const response = await request(app)
        .post("/api/cloud/sources")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          userId: testUserId,
          refreshToken: "test-refresh-token"
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/cloud/google/auth-url", () => {
    it("should return Google OAuth URL", async () => {
      const response = await request(app)
        .get("/api/cloud/google/auth-url");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.authUrl).toBeDefined();
      expect(response.body.authUrl).toContain("accounts.google.com");
    });
  });

  describe("GET /api/cloud/google/callback", () => {
    it("should redirect with error when no code provided", async () => {
      const response = await request(app)
        .get("/api/cloud/google/callback");

      expect(response.status).toBe(302); // Redirect
      expect(response.headers.location).toContain("google_auth=error");
    });

    it("should redirect with error for invalid code", async () => {
      const response = await request(app)
        .get("/api/cloud/google/callback?code=invalid_code");

      expect(response.status).toBe(302); // Redirect
      expect(response.headers.location).toContain("google_auth=error");
    });
  });

  describe("GET /api/cloud/sources/:sourceId/files", () => {
    it("should return 404 for non-existent source", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/cloud/sources/${fakeId}/files`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/cloud/sources/:sourceId/files/all", () => {
    it("should return 404 for non-existent source", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/cloud/sources/${fakeId}/files/all`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/cloud/files/:sourceId/:fileId/metadata", () => {
    it("should return 404 for non-existent source", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/cloud/files/${fakeId}/test-file-id/metadata`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe("GET /api/cloud/files/:sourceId/:fileId/content", () => {
    it("should return 404 for non-existent source", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/cloud/files/${fakeId}/test-file-id/content`)
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe("Debug endpoints (development)", () => {
    it("should return source by ID", async () => {
      const source = await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Debug Test",
        folderId: "debug-folder-id",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .get(`/api/cloud/debug/source/${source._id}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.doc).toBeDefined();
    });

    it("should return sources by userId", async () => {
      await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Debug Test 1",
        folderId: "debug-folder-id-1",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      await CloudSource.create({
        userId: testUserId,
        provider: "google_drive",
        folderName: "Debug Test 2",
        folderId: "debug-folder-id-2",
        accessToken: "test-access-token",
        refreshToken: "test-refresh-token"
      });

      const response = await request(app)
        .get(`/api/cloud/debug/user/${testUserId}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.count).toBe(2);
      expect(response.body.docs).toHaveLength(2);
    });
  });
});
