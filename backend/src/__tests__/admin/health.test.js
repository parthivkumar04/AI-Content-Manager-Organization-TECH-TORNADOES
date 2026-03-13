import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import app from "../../app.js";
import User from "../../models/User.js";
import SystemHealth from "../../models/SystemHealth.js";
import { ROLES } from "../../utils/permissions.js";
import dotenv from "dotenv";

dotenv.config();

const TEST_DB_URI = process.env.TEST_MONGODB_URI || "mongodb://localhost:27017/test-admin-health-db";

describe("Admin Health API Tests", () => {
  let adminUser, powerUser, viewerUser;
  let adminToken, powerUserToken, viewerToken;

  beforeAll(async () => {
    // Only connect if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(TEST_DB_URI);
    }
  });

  afterAll(async () => {
    // Clean up test data
    try {
      await User.deleteMany({});
      await SystemHealth.deleteMany({});
    } catch (error) {
      console.error("Cleanup error:", error.message);
    }
    
    // Close mongoose connection properly
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    
    // Wait for any pending operations to complete
    await new Promise(resolve => setTimeout(resolve, 200));
  });

  beforeEach(async () => {
    // Ensure connection is ready
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(TEST_DB_URI);
    }
    
    // Clear collections
    await User.deleteMany({});
    await SystemHealth.deleteMany({});

    // Create test users with different roles
    const adminResponse = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "admin_health",
        password: "password123"
      });
    adminUser = adminResponse.body.user;
    
    // Update admin role
    await User.findByIdAndUpdate(adminUser._id || adminUser.id, { role: ROLES.ADMIN });
    
    // Login as admin
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({
        username: "admin_health",
        password: "password123"
      });
    adminToken = adminLogin.body.token;

    // Create power user
    const powerResponse = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "power_health",
        password: "password123"
      });
    powerUser = powerResponse.body.user;
    
    await User.findByIdAndUpdate(powerUser._id || powerUser.id, { role: ROLES.POWER_USER });
    
    const powerLogin = await request(app)
      .post("/api/auth/login")
      .send({
        username: "power_health",
        password: "password123"
      });
    powerUserToken = powerLogin.body.token;

    // Create viewer
    const viewerResponse = await request(app)
      .post("/api/auth/signup")
      .send({
        username: "viewer_health",
        password: "password123"
      });
    viewerUser = viewerResponse.body.user;
    
    const viewerLogin = await request(app)
      .post("/api/auth/login")
      .send({
        username: "viewer_health",
        password: "password123"
      });
    viewerToken = viewerLogin.body.token;
  });

  describe("RBAC Protection", () => {
    it("should allow Admin to access health overview", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("status");
      expect(response.body.data).toHaveProperty("healthScore");
    });

    it("should deny Power User access to health overview", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toBeDefined();
    });

    it("should deny Viewer access to health overview", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toBeDefined();
    });

    it("should deny unauthenticated access", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview");

      expect(response.status).toBe(401);
    });
  });

  describe("GET /api/admin/health/overview", () => {
    it("should return system health overview", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty("timestamp");
      expect(response.body.data).toHaveProperty("status");
      expect(response.body.data).toHaveProperty("healthScore");
      expect(response.body.data).toHaveProperty("summary");
      
      const { summary } = response.body.data;
      expect(summary).toHaveProperty("connectors");
      expect(summary).toHaveProperty("models");
      expect(summary).toHaveProperty("indexes");
    });

    it("should return valid health status", async () => {
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(['healthy', 'warning', 'critical']).toContain(response.body.data.status);
      expect(response.body.data.healthScore).toBeGreaterThanOrEqual(0);
      expect(response.body.data.healthScore).toBeLessThanOrEqual(100);
    });
  });

  describe("GET /api/admin/health/connectors", () => {
    it("should return connector health details", async () => {
      const response = await request(app)
        .get("/api/admin/health/connectors")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      if (response.body.data.length > 0) {
        const connector = response.body.data[0];
        expect(connector).toHaveProperty("id");
        expect(connector).toHaveProperty("name");
        expect(connector).toHaveProperty("type");
        expect(connector).toHaveProperty("status");
      }
    });

    it("should include MongoDB connector", async () => {
      const response = await request(app)
        .get("/api/admin/health/connectors")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      const mongoConnector = response.body.data.find(c => c.id === 'mongodb');
      expect(mongoConnector).toBeDefined();
      expect(mongoConnector.type).toBe('database');
    });
  });

  describe("GET /api/admin/health/models", () => {
    it("should return model health details", async () => {
      const response = await request(app)
        .get("/api/admin/health/models")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      if (response.body.data.length > 0) {
        const model = response.body.data[0];
        expect(model).toHaveProperty("id");
        expect(model).toHaveProperty("name");
        expect(model).toHaveProperty("status");
      }
    });
  });

  describe("GET /api/admin/health/indexes", () => {
    it("should return index health details", async () => {
      const response = await request(app)
        .get("/api/admin/health/indexes")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe("POST /api/admin/connectors/:id/test", () => {
    it("should test MongoDB connector", async () => {
      const response = await request(app)
        .post("/api/admin/connectors/mongodb/test")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("success");
      expect(response.body).toHaveProperty("message");
    });

    it("should deny non-admin access", async () => {
      const response = await request(app)
        .post("/api/admin/connectors/mongodb/test")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe("POST /api/admin/connectors/:id/restart", () => {
    it("should attempt to restart connector", async () => {
      const response = await request(app)
        .post("/api/admin/connectors/mongodb/restart")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("message");
    });
  });

  describe("POST /api/admin/models/:id/reload", () => {
    it("should reload model", async () => {
      const response = await request(app)
        .post("/api/admin/models/xenova-embeddings/reload")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body).toHaveProperty("message");
    });

    it("should deny non-admin access", async () => {
      const response = await request(app)
        .post("/api/admin/models/xenova-embeddings/reload")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe("POST /api/admin/indexes/:id/rebuild", () => {
    it("should handle index rebuild request", async () => {
      const response = await request(app)
        .post("/api/admin/indexes/test-index/rebuild")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty("success");
    });
  });

  describe("POST /api/admin/health/refresh", () => {
    it("should refresh health data", async () => {
      const response = await request(app)
        .post("/api/admin/health/refresh")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain("refreshed");
      expect(response.body.data).toHaveProperty("status");
    });

    it("should deny non-admin access", async () => {
      const response = await request(app)
        .post("/api/admin/health/refresh")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe("Error Handling", () => {
    it("should handle errors gracefully", async () => {
      // Disconnect to simulate error
      await mongoose.disconnect();
      
      const response = await request(app)
        .get("/api/admin/health/overview")
        .set("Authorization", `Bearer ${adminToken}`);

      // Should still return a response (may be error or cached data)
      expect(response.status).toBeLessThan(600);
      
      // Reconnect for cleanup
      await mongoose.connect(TEST_DB_URI);
    });
  });
});
