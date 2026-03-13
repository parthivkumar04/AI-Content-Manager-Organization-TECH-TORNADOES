import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app.js";
import User, { ROLES, ROLE_PERMISSIONS } from "../models/User.js";
import { hasPermission, can, isAdmin, isPowerUser, canModify } from "../utils/permissions.js";
import dotenv from "dotenv";

dotenv.config();

// Set default test environment variables if not set
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "test-secret-key-for-jest";
}
if (!process.env.JWT_EXPIRES_IN) {
  process.env.JWT_EXPIRES_IN = "7d";
}

const TEST_DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/test-rbac-db";

describe("RBAC - Backend Tests", () => {
  let adminUser, powerUser, viewerUser;
  let adminToken, powerUserToken, viewerToken;

  beforeAll(async () => {
    // Connect to test database
    await mongoose.connect(TEST_DB_URI);
  });

  afterAll(async () => {
    // Clean up test database
    await User.deleteMany({});
    
    // Close mongoose connection properly
    await mongoose.disconnect();
    
    // Wait for any pending operations to complete
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  beforeEach(async () => {
    // Clear users before each test
    await User.deleteMany({});

    // Create test users with different roles
    adminUser = await User.create({
      username: "admin",
      passwordHash: "$2b$10$abcdefghijklmnopqrstuv", // Mock hash
      role: ROLES.ADMIN
    });

    powerUser = await User.create({
      username: "poweruser",
      passwordHash: "$2b$10$abcdefghijklmnopqrstuv",
      role: ROLES.POWER_USER
    });

    viewerUser = await User.create({
      username: "viewer",
      passwordHash: "$2b$10$abcdefghijklmnopqrstuv",
      role: ROLES.VIEWER
    });

    // Generate tokens for each user
    adminToken = jwt.sign(
      { id: adminUser._id, username: adminUser.username, role: adminUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    powerUserToken = jwt.sign(
      { id: powerUser._id, username: powerUser.username, role: powerUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    viewerToken = jwt.sign(
      { id: viewerUser._id, username: viewerUser.username, role: viewerUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  describe("User Model - Roles and Permissions", () => {
    it("should have correct role constants defined", () => {
      expect(ROLES.ADMIN).toBe("admin");
      expect(ROLES.POWER_USER).toBe("power_user");
      expect(ROLES.VIEWER).toBe("viewer");
    });

    it("should have correct permissions for Admin role", () => {
      const permissions = ROLE_PERMISSIONS[ROLES.ADMIN];
      expect(permissions).toContain("create");
      expect(permissions).toContain("read");
      expect(permissions).toContain("update");
      expect(permissions).toContain("delete");
      expect(permissions).toContain("manage_users");
      expect(permissions).toContain("manage_settings");
    });

    it("should have correct permissions for Power User role", () => {
      const permissions = ROLE_PERMISSIONS[ROLES.POWER_USER];
      expect(permissions).toContain("create");
      expect(permissions).toContain("read");
      expect(permissions).toContain("update");
      expect(permissions).not.toContain("delete");
      expect(permissions).not.toContain("manage_users");
    });

    it("should have correct permissions for Viewer role", () => {
      const permissions = ROLE_PERMISSIONS[ROLES.VIEWER];
      expect(permissions).toContain("read");
      expect(permissions).not.toContain("create");
      expect(permissions).not.toContain("update");
      expect(permissions).not.toContain("delete");
    });

    it("should return correct permissions via getPermissions method", () => {
      const adminPermissions = adminUser.getPermissions();
      expect(adminPermissions).toEqual(ROLE_PERMISSIONS[ROLES.ADMIN]);

      const powerUserPermissions = powerUser.getPermissions();
      expect(powerUserPermissions).toEqual(ROLE_PERMISSIONS[ROLES.POWER_USER]);

      const viewerPermissions = viewerUser.getPermissions();
      expect(viewerPermissions).toEqual(ROLE_PERMISSIONS[ROLES.VIEWER]);
    });

    it("should check permissions correctly via hasPermission method", () => {
      expect(adminUser.hasPermission("delete")).toBe(true);
      expect(powerUser.hasPermission("delete")).toBe(false);
      expect(viewerUser.hasPermission("delete")).toBe(false);

      expect(adminUser.hasPermission("create")).toBe(true);
      expect(powerUser.hasPermission("create")).toBe(true);
      expect(viewerUser.hasPermission("create")).toBe(false);

      expect(adminUser.hasPermission("read")).toBe(true);
      expect(powerUser.hasPermission("read")).toBe(true);
      expect(viewerUser.hasPermission("read")).toBe(true);
    });
  });

  describe("Permission Utility Functions", () => {
    it("hasPermission should work correctly", () => {
      const admin = { role: ROLES.ADMIN };
      const powerUserObj = { role: ROLES.POWER_USER };
      const viewer = { role: ROLES.VIEWER };

      expect(hasPermission(admin, "delete")).toBe(true);
      expect(hasPermission(powerUserObj, "delete")).toBe(false);
      expect(hasPermission(viewer, "delete")).toBe(false);

      expect(hasPermission(admin, "create")).toBe(true);
      expect(hasPermission(powerUserObj, "create")).toBe(true);
      expect(hasPermission(viewer, "create")).toBe(false);
    });

    it("can.create should work correctly", () => {
      expect(can.create({ role: ROLES.ADMIN })).toBe(true);
      expect(can.create({ role: ROLES.POWER_USER })).toBe(true);
      expect(can.create({ role: ROLES.VIEWER })).toBe(false);
    });

    it("can.update should work correctly", () => {
      expect(can.update({ role: ROLES.ADMIN })).toBe(true);
      expect(can.update({ role: ROLES.POWER_USER })).toBe(true);
      expect(can.update({ role: ROLES.VIEWER })).toBe(false);
    });

    it("can.delete should work correctly", () => {
      expect(can.delete({ role: ROLES.ADMIN })).toBe(true);
      expect(can.delete({ role: ROLES.POWER_USER })).toBe(false);
      expect(can.delete({ role: ROLES.VIEWER })).toBe(false);
    });

    it("can.read should work correctly", () => {
      expect(can.read({ role: ROLES.ADMIN })).toBe(true);
      expect(can.read({ role: ROLES.POWER_USER })).toBe(true);
      expect(can.read({ role: ROLES.VIEWER })).toBe(true);
    });

    it("can.manageUsers should work correctly", () => {
      expect(can.manageUsers({ role: ROLES.ADMIN })).toBe(true);
      expect(can.manageUsers({ role: ROLES.POWER_USER })).toBe(false);
      expect(can.manageUsers({ role: ROLES.VIEWER })).toBe(false);
    });

    it("isAdmin should identify admin correctly", () => {
      expect(isAdmin({ role: ROLES.ADMIN })).toBe(true);
      expect(isAdmin({ role: ROLES.POWER_USER })).toBe(false);
      expect(isAdmin({ role: ROLES.VIEWER })).toBe(false);
    });

    it("isPowerUser should identify power user correctly", () => {
      expect(isPowerUser({ role: ROLES.ADMIN })).toBe(true); // Admin is also power user
      expect(isPowerUser({ role: ROLES.POWER_USER })).toBe(true);
      expect(isPowerUser({ role: ROLES.VIEWER })).toBe(false);
    });

    it("canModify should check ownership correctly", () => {
      const userId = "123";
      const admin = { id: "456", role: ROLES.ADMIN };
      const powerUserObj = { id: "789", role: ROLES.POWER_USER };

      // Admin can modify any resource
      expect(canModify(admin, userId)).toBe(true);

      // Power user can only modify own resources
      expect(canModify(powerUserObj, "789")).toBe(true);
      expect(canModify(powerUserObj, userId)).toBe(false);
    });
  });

  describe("Middleware - Authentication", () => {
    it("should allow access with valid token", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it("should return 401 without token", async () => {
      const response = await request(app)
        .get("/api/users/me");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Unauthorized");
    });

    it("should return 403 with invalid token", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(403);
      expect(response.body.message).toBe("Invalid or expired token");
    });

    it("should return 401 with malformed Authorization header", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", "InvalidFormat token");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Unauthorized");
    });
  });

  describe("Middleware - Role-Based Access (permit)", () => {
    it("should allow Admin to access admin-only routes", async () => {
      const response = await request(app)
        .get("/api/admin")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    it("should block Power User from admin-only routes", async () => {
      const response = await request(app)
        .get("/api/admin")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain("Forbidden");
    });

    it("should block Viewer from admin-only routes", async () => {
      const response = await request(app)
        .get("/api/admin")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain("Forbidden");
    });
  });

  describe("API Endpoints - User Management (Admin Only)", () => {
    it("Admin should be able to get all users", async () => {
      const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it("Power User should not be able to get all users", async () => {
      const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
    });

    it("Viewer should not be able to get all users", async () => {
      const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
    });

    it("Admin should be able to update user roles", async () => {
      const response = await request(app)
        .patch(`/api/users/${viewerUser._id}/role`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ role: ROLES.POWER_USER });

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe(ROLES.POWER_USER);
    });

    it("Power User should not be able to update user roles", async () => {
      const response = await request(app)
        .patch(`/api/users/${viewerUser._id}/role`)
        .set("Authorization", `Bearer ${powerUserToken}`)
        .send({ role: ROLES.POWER_USER });

      expect(response.status).toBe(403);
    });

    it("Admin should not be able to change own role", async () => {
      const response = await request(app)
        .patch(`/api/users/${adminUser._id}/role`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ role: ROLES.VIEWER });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain("Cannot change your own role");
    });

    it("Admin should be able to delete users", async () => {
      const response = await request(app)
        .delete(`/api/users/${viewerUser._id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain("deleted successfully");
    });

    it("Power User should not be able to delete users", async () => {
      const response = await request(app)
        .delete(`/api/users/${viewerUser._id}`)
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
    });

    it("Admin should not be able to delete own account", async () => {
      const response = await request(app)
        .delete(`/api/users/${adminUser._id}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.message).toContain("Cannot delete your own account");
    });
  });

  describe("API Endpoints - Current User Profile", () => {
    it("Admin should be able to get own profile", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.username).toBe("admin");
      expect(response.body.role).toBe(ROLES.ADMIN);
      expect(response.body.permissions).toBeDefined();
      expect(response.body.permissions).toContain("delete");
    });

    it("Power User should be able to get own profile", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body.username).toBe("poweruser");
      expect(response.body.role).toBe(ROLES.POWER_USER);
      expect(response.body.permissions).toBeDefined();
      expect(response.body.permissions).not.toContain("delete");
    });

    it("Viewer should be able to get own profile", async () => {
      const response = await request(app)
        .get("/api/users/me")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.username).toBe("viewer");
      expect(response.body.role).toBe(ROLES.VIEWER);
      expect(response.body.permissions).toBeDefined();
      expect(response.body.permissions).toEqual(["read"]);
    });
  });

  describe("Role Assignment - Default and Validation", () => {
    it("should assign viewer role by default on signup", async () => {
      const response = await request(app)
        .post("/api/auth/signup")
        .send({
          username: "newuser",
          password: "password123"
        });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe(ROLES.VIEWER);
    });

    it("should include permissions in login response", async () => {
      // First create a user
      await request(app)
        .post("/api/auth/signup")
        .send({
          username: "testuser",
          password: "password123"
        });

      // Then login
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          username: "testuser",
          password: "password123"
        });

      expect(response.status).toBe(200);
      expect(response.body.user.permissions).toBeDefined();
      expect(Array.isArray(response.body.user.permissions)).toBe(true);
    });

    it("should reject invalid role assignments", async () => {
      const response = await request(app)
        .patch(`/api/users/${viewerUser._id}/role`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ role: "invalid_role" });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain("Invalid role");
    });
  });

  describe("Permission-Based Endpoint Protection", () => {
    it("should allow Admin and Power User to create (if endpoint exists)", async () => {
      // This is a conceptual test - adjust based on your actual endpoints
      // Example: POST /api/content
      // You would need to implement this endpoint in your app for this test to work
    });

    it("should allow Admin and Power User to update (if endpoint exists)", async () => {
      // This is a conceptual test - adjust based on your actual endpoints
      // Example: PATCH /api/content/:id
    });

    it("should only allow Admin to delete (if endpoint exists)", async () => {
      // This is a conceptual test - adjust based on your actual endpoints
      // Example: DELETE /api/content/:id
    });

    it("should allow all authenticated users to read (if endpoint exists)", async () => {
      // This is a conceptual test - adjust based on your actual endpoints
      // Example: GET /api/content
    });
  });

  describe("Token Payload Validation", () => {
    it("should include role in JWT token payload", () => {
      const decoded = jwt.verify(adminToken, process.env.JWT_SECRET);
      expect(decoded.role).toBe(ROLES.ADMIN);
    });

    it("should include username in JWT token payload", () => {
      const decoded = jwt.verify(adminToken, process.env.JWT_SECRET);
      expect(decoded.username).toBe("admin");
    });

    it("should include user id in JWT token payload", () => {
      const decoded = jwt.verify(adminToken, process.env.JWT_SECRET);
      expect(decoded.id).toBeDefined();
    });
  });

  describe("Security - Privilege Escalation Prevention", () => {
    it("should prevent users from changing their own role", async () => {
      const response = await request(app)
        .patch(`/api/users/${powerUser._id}/role`)
        .set("Authorization", `Bearer ${powerUserToken}`)
        .send({ role: ROLES.ADMIN });

      expect(response.status).toBe(403);
    });

    it("should prevent users from deleting their own account", async () => {
      const response = await request(app)
        .delete(`/api/users/${powerUser._id}`)
        .set("Authorization", `Bearer ${powerUserToken}`);

      expect(response.status).toBe(403);
    });

    it("should not expose password hashes in API responses", async () => {
      const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      response.body.forEach(user => {
        expect(user).not.toHaveProperty("passwordHash");
      });
    });
  });

  describe("Error Messages", () => {
    it("should return descriptive error for insufficient permissions", async () => {
      const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
      expect(response.body.message).toContain("Forbidden");
      expect(response.body.message).toContain("insufficient permissions");
    });

    it("should return descriptive error for unauthorized access", async () => {
      const response = await request(app)
        .get("/api/users/me");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Unauthorized");
    });
  });
});
