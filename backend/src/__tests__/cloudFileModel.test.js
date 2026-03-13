import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import dotenv from "dotenv";
import CloudSource from "../models/CloudSource.js";
import CloudFile from "../models/CloudFile.js";

dotenv.config();

const TEST_DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/test-cloudfile-db";

describe("CloudFile Model", () => {
    let source;

    beforeAll(async () => {
        await mongoose.connect(TEST_DB_URI);
    });

    afterAll(async () => {
        await CloudFile.deleteMany({});
        await CloudSource.deleteMany({});
        
        // Close mongoose connection properly
        await mongoose.disconnect();
        
        // Wait for any pending operations to complete
        await new Promise(resolve => setTimeout(resolve, 100));
    });

    beforeEach(async () => {
        await CloudFile.deleteMany({});
        await CloudSource.deleteMany({});
        source = await CloudSource.create({
            userId: "user-123",
            accessToken: "dummy-token",
            refreshToken: "dummy-refresh"
        });
    });

    it("creates and stores a cloud file with defaults", async () => {
        const doc = await CloudFile.create({
            sourceId: source._id,
            provider: "google_drive",
            fileId: "abc123",
            name: "Report.txt",
            mimeType: "text/plain",
            size: 1024,
            modifiedTime: new Date("2024-01-01T00:00:00Z")
        });

        expect(doc.deleted).toBe(false);
        expect(doc.createdAt).toBeInstanceOf(Date);
        expect(doc.updatedAt).toBeInstanceOf(Date);
        expect(doc.sourceId.toString()).toBe(source._id.toString());
    });

    it("enforces unique (sourceId,fileId) combination", async () => {
        await CloudFile.create({
            sourceId: source._id,
            provider: "google_drive",
            fileId: "dup123",
            name: "A.txt",
            mimeType: "text/plain",
            size: 10,
            modifiedTime: new Date()
        });

        let errorCaught = null;
        try {
            await CloudFile.create({
                sourceId: source._id,
                provider: "google_drive",
                fileId: "dup123",
                name: "B.txt",
                mimeType: "text/plain",
                size: 11,
                modifiedTime: new Date()
            });
        } catch (err) {
            errorCaught = err;
        }
        expect(errorCaught).toBeTruthy();
        // Mongo duplicate key error code
        expect(errorCaught.code).toBe(11000);
    });

    it("marks a file deleted and sets deletedAt", async () => {
        const doc = await CloudFile.create({
            sourceId: source._id,
            provider: "google_drive",
            fileId: "will-delete",
            name: "Remove.txt",
            mimeType: "text/plain",
            size: 55,
            modifiedTime: new Date()
        });

        doc.deleted = true;
        doc.deletedAt = new Date();
        await doc.save();

        const found = await CloudFile.findOne({ fileId: "will-delete" });
        expect(found.deleted).toBe(true);
        expect(found.deletedAt).toBeInstanceOf(Date);
    });
});
