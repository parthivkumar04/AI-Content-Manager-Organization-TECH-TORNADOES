/**
 * Unit Tests for Google Drive Service
 * Tests the Google Drive API integration functions
 */

import { describe, it, expect, beforeAll } from "@jest/globals";
import {
  getOAuth2Client,
  getAuthUrl,
} from "../services/googleDrive.js";

describe("Google Drive Service", () => {
  beforeAll(() => {
    // Set up environment variables
    process.env.GOOGLE_CLIENT_ID = "test-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-client-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost:5050/api/cloud/google/callback";
  });

  describe("getOAuth2Client", () => {
    it("should create OAuth2 client with correct credentials", () => {
      const client = getOAuth2Client();

      expect(client).toBeDefined();
      expect(client.credentials).toBeDefined();
    });

    it("should throw error when client ID is missing", () => {
      const originalClientId = process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_ID;

      expect(() => getOAuth2Client()).toThrow(
        "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment"
      );

      process.env.GOOGLE_CLIENT_ID = originalClientId;
    });

    it("should throw error when client secret is missing", () => {
      const originalSecret = process.env.GOOGLE_CLIENT_SECRET;
      delete process.env.GOOGLE_CLIENT_SECRET;

      expect(() => getOAuth2Client()).toThrow(
        "Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in environment"
      );

      process.env.GOOGLE_CLIENT_SECRET = originalSecret;
    });
  });

  describe("getAuthUrl", () => {
    it("should generate Google OAuth URL", () => {
      const authUrl = getAuthUrl();

      expect(authUrl).toBeDefined();
      expect(typeof authUrl).toBe("string");
      expect(authUrl).toContain("accounts.google.com");
      expect(authUrl).toContain("oauth2");
    });

    it("should include correct scope in auth URL", () => {
      const authUrl = getAuthUrl();

      expect(authUrl).toContain("scope");
      expect(authUrl).toContain("drive.readonly");
    });

    it("should include access_type=offline in auth URL", () => {
      const authUrl = getAuthUrl();

      expect(authUrl).toContain("access_type=offline");
    });
  });
});
