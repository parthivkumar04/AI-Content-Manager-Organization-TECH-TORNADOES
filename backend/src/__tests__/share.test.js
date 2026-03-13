import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../server.js'; // Correct: ../server.js
import { clearPreviousData } from '../routes/share.js'; // Correct: ../routes/share.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { jest } from '@jest/globals';

// --- ES Module fix for __dirname ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Setup ---
let mongoServer;
const UPLOAD_PATH = path.join(__dirname, '../uploads'); 
const TEST_FILE_PATH = path.join(__dirname, '../routes/test-file.txt'); 

// Get the ShareLink model
const ShareLink = mongoose.model('ShareLink');

// --- Test Hooks (Setup/Teardown) ---
beforeAll(async () => {
  // 1. Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  // 2. Connect mongoose to the test DB
  await mongoose.connect(mongoUri);

  // 3. Ensure upload dir exists for tests
  if (!fs.existsSync(UPLOAD_PATH)) {
    fs.mkdirSync(UPLOAD_PATH);
  }
  // 4. Create the dummy test file
  if (!fs.existsSync(TEST_FILE_PATH)) {
    fs.writeFileSync(TEST_FILE_PATH, 'hello world');
  }
});

afterAll(async () => {
  // 1. Disconnect Mongoose
  await mongoose.disconnect();
  // 2. Stop in-memory MongoDB
  await mongoServer.stop();
  // 3. Clean up uploads
  await clearPreviousData();
  // 4. Clean up the dummy test file
  if (fs.existsSync(TEST_FILE_PATH)) {
    fs.unlinkSync(TEST_FILE_PATH);
  }
});

// --- FIX 1: Removed redundant ShareLink.deleteMany({}) ---
beforeEach(async () => {
  // clearPreviousData() ALREADY deletes from the DB and clears files.
  await clearPreviousData();
});

// --- Test Suite ---
describe('File Sharing API (/routes/share.js)', () => {
  
  // Test the /api/upload route
  describe('POST /api/upload', () => {
    it('should upload a file, save to DB, and return a linkId', async () => {
      const res = await request(app)
        .post('/api/upload')
        .field('originalName', 'my-test-file.txt')
        .attach('sharedFile', TEST_FILE_PATH);

      // Check HTTP Response
      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('linkId');

      // Check Database
      const link = await ShareLink.findOne({ linkId: res.body.linkId });
      expect(link).not.toBeNull();
      expect(link.originalName).toBe('my-test-file.txt');
      expect(link.mimeType).toBe('text/plain');

      // Check File System
      expect(fs.existsSync(link.filePath)).toBe(true);
    });

    it('should return 400 if no file is provided', async () => {
      const res = await request(app)
        .post('/api/upload')
        .field('originalName', 'no-file');

      expect(res.statusCode).toBe(400);
      expect(res.text).toBe('No file uploaded.');
    });

    it('should return 500 on a database save error', async () => {
      // Spy on the 'save' method and make it fail once
      jest.spyOn(ShareLink.prototype, 'save').mockImplementationOnce(() => 
        Promise.reject(new Error('Mock DB Error'))
      );

      const res = await request(app)
        .post('/api/upload')
        .attach('sharedFile', TEST_FILE_PATH);

      expect(res.statusCode).toBe(500);
      expect(res.text).toBe('Server error');

      // Restore the original function
      jest.restoreAllMocks();
    });
  });

  // Test the /api/share/:linkId route
  describe('GET /api/share/:linkId', () => {
    let testLink;

    // Helper: create a link before each test in this block
    beforeEach(async () => {
      const res = await request(app)
        .post('/api/upload')
        .attach('sharedFile', TEST_FILE_PATH);
      testLink = await ShareLink.findOne({ linkId: res.body.linkId });
    });

    it('should return the file for a valid linkId', async () => {
      const res = await request(app).get(`/api/share/${testLink.linkId}`);

      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toBe('text/plain');
      // --- FIX 2: Use res.text for file content, not res.body ---
      expect(res.text).toBe('hello world');
    });

    it('should return 404 for a non-existent linkId', async () => {
      const res = await request(app).get('/api/share/invalid-id-123');
      expect(res.statusCode).toBe(404);
      expect(res.text).toBe('Link not found or expired.');
    });

    it('should return 404 if link exists but file is missing from disk', async () => {
      // Manually delete the file from the filesystem
      fs.unlinkSync(testLink.filePath);

      const res = await request(app).get(`/api/share/${testLink.linkId}`);
      expect(res.statusCode).toBe(404);
      expect(res.text).toBe('File not found.');
    });
  });

  // Test the exported clearPreviousData function
  describe('Unit Test: clearPreviousData()', () => {
    
    it('should delete all files from /uploads and all documents from DB', async () => {
      // 1. Setup: Create a file and a DB entry
      const res = await request(app)
        .post('/api/upload')
        .attach('sharedFile', TEST_FILE_PATH);
      const link = await ShareLink.findOne({ linkId: res.body.linkId });

      // 2. Verify setup
      expect(fs.existsSync(link.filePath)).toBe(true);
      expect(await ShareLink.countDocuments()).toBe(1);

      // 3. Run the function
      await clearPreviousData();

      // 4. Assert cleanup
      expect(fs.existsSync(link.filePath)).toBe(false);
      expect(await ShareLink.countDocuments()).toBe(0);
    });

    it('should create the /uploads directory if it does not exist', async () => {
      // 1. Setup: Remove the directory
      fs.rmSync(UPLOAD_PATH, { recursive: true, force: true });
      expect(fs.existsSync(UPLOAD_PATH)).toBe(false);

      // 2. Run the function
      await clearPreviousData();

      // 3. Assert creation
      expect(fs.existsSync(UPLOAD_PATH)).toBe(true);
    });

    it('should log an error if clearing /uploads fails', async () => {
      // Spy on console.error and fs.readdirSync to make it fail
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      jest.spyOn(fs, 'readdirSync').mockImplementationOnce(() => {
        throw new Error('Mock FS Error');
      });

      await clearPreviousData();
      
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ Error clearing /uploads folder:',
        expect.any(Error)
      );

      // Restore spies
      consoleSpy.mockRestore();
      jest.restoreAllMocks();
    });

    it('should log an error if clearing DB fails', async () => {
      // Spy on console.error and ShareLink.deleteMany
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      jest.spyOn(ShareLink, 'deleteMany').mockImplementationOnce(() => {
        throw new Error('Mock DB Error');
      });

      await clearPreviousData();
      
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ Error clearing ShareLink collection:',
        expect.any(Error)
      );
      
      // Restore spies
      consoleSpy.mockRestore();
      jest.restoreAllMocks();
    });
  });
});