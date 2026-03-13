import { describe, it, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import mongoose from "mongoose";
import dotenv from "dotenv";
import CloudSource from "../models/CloudSource.js";
import CloudFile from "../models/CloudFile.js";
import { snapshotSync } from "../services/cloudSync.js";

dotenv.config();

const TEST_DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/test-cloudsync-db";

beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
        await mongoose.connect(TEST_DB_URI);
    }
}, 10000);

afterAll(async () => {
    await CloudFile.deleteMany({});
    await CloudSource.deleteMany({});
    await new Promise(resolve => setTimeout(resolve, 200));
}, 10000);

beforeEach(async () => {
    await CloudFile.deleteMany({});
    await CloudSource.deleteMany({});
    await new Promise(resolve => setTimeout(resolve, 50));
});

afterEach(async () => {
    await CloudFile.deleteMany({});
    await CloudSource.deleteMany({});
});

describe("snapshotSync incremental behavior", () => {
    it("performs insert, update, and delete across successive syncs", async () => {
        const source = await CloudSource.create({
            userId: "user-abc",
            accessToken: "token-1",
            refreshToken: "refresh-1",
            folderId: "root"
        });

        // 1) Initial listing: two files + one folder (folder skipped)
        const first = await snapshotSync(source._id, {
            recursive: true, limit: 100, driveListFn: () => [
                { id: "f1", name: "Alpha.txt", mimeType: "text/plain", size: 10, modifiedTime: "2024-01-01T00:00:00Z" },
                { id: "f2", name: "Beta.txt", mimeType: "text/plain", size: 20, modifiedTime: "2024-01-02T00:00:00Z" },
                { id: "folder1", name: "Docs", mimeType: "application/vnd.google-apps.folder" }
            ]
        });
        expect(first.counts.inserted).toBe(2);
        expect(first.counts.updated).toBe(0);
        expect(first.counts.deleted).toBe(0);
        expect(await CloudFile.countDocuments({ sourceId: source._id, deleted: false })).toBe(2);
        const afterFirst = await CloudSource.findById(source._id);
        expect(afterFirst.lastSyncAt).toBeInstanceOf(Date);

        // 2) Second listing: f1 changed (name & size), f2 unchanged
        const second = await snapshotSync(source._id, {
            recursive: true, limit: 100, driveListFn: () => [
                { id: "f1", name: "AlphaRenamed.txt", mimeType: "text/plain", size: 15, modifiedTime: "2024-01-01T00:00:00Z" },
                { id: "f2", name: "Beta.txt", mimeType: "text/plain", size: 20, modifiedTime: "2024-01-02T00:00:00Z" }
            ]
        });
        expect(second.counts.inserted).toBe(0);
        expect(second.counts.updated).toBe(1); // f1
        expect(second.counts.deleted).toBe(0);
        const f1Doc = await CloudFile.findOne({ fileId: "f1" });
        expect(f1Doc.name).toBe("AlphaRenamed.txt");
        expect(f1Doc.size).toBe(15);

        // 3) Third listing: only f2 remains (f1 deleted)
        const third = await snapshotSync(source._id, {
            recursive: true, limit: 100, driveListFn: () => [
                { id: "f2", name: "Beta.txt", mimeType: "text/plain", size: 20, modifiedTime: "2024-01-02T00:00:00Z" }
            ]
        });
        expect(third.counts.inserted).toBe(0);
        expect(third.counts.updated).toBe(0);
        expect(third.counts.deleted).toBe(1); // f1 marked deleted
        const f1Deleted = await CloudFile.findOne({ fileId: "f1" });
        expect(f1Deleted.deleted).toBe(true);
        expect(f1Deleted.deletedAt).toBeInstanceOf(Date);
    });

    it("skips folder mimeTypes and does not insert them", async () => {
        const source = await CloudSource.create({
            userId: "user-folders",
            accessToken: "token-x",
            refreshToken: "refresh-x",
            folderId: "root"
        });

        const result = await snapshotSync(source._id, {
            driveListFn: () => [
                { id: "folderX", name: "SkipMe", mimeType: "application/vnd.google-apps.folder" },
                { id: "doc1", name: "Doc.txt", mimeType: "text/plain", size: 5, modifiedTime: "2024-02-01T00:00:00Z" }
            ]
        });
        expect(result.counts.inserted).toBe(1);
        expect(await CloudFile.countDocuments({ sourceId: source._id })).toBe(1);
        const folderRecord = await CloudFile.findOne({ fileId: "folderX" });
        expect(folderRecord).toBeNull();
    });
});
