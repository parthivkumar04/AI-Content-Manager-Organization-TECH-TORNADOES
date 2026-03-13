import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import { nanoid } from "nanoid";
import { fileURLToPath } from "url";

// --- ES Module fix for __dirname ---
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- Setup ---
const router = express.Router(); // Use an Express Router
const UPLOAD_PATH = path.join(__dirname, "../uploads"); // Go "up" one level from /routes

// --- MongoDB Model ---
const ShareLinkSchema = new mongoose.Schema({
  linkId: { type: String, required: true, unique: true },
  originalName: { type: String, required: true },
  filePath: { type: String, required: true },
  mimeType: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const ShareLink = mongoose.models.ShareLink || mongoose.model("ShareLink", ShareLinkSchema);

// --- Multer Setup ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_PATH);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${nanoid(10)}${ext}`);
  },
});
const upload = multer({ storage: storage });

// --- Routes ---
// Note: These paths are relative to where this router is mounted in server.js
// Since we will mount it at "/api", this becomes "/api/upload"
router.post(
  "/upload",
  upload.single("sharedFile"),
  async (req, res) => {
    console.log('[Share] 📡 File upload request received');
    if (!req.file) {
      console.log('[Share] ❌ No file uploaded');
      return res.status(400).send("No file uploaded.");
    }
    try {
      const fileName = req.body.originalName || req.file.originalname;
      console.log('[Share] Uploading file:', fileName);
      
      const newLink = new ShareLink({
        linkId: nanoid(12),
        originalName: fileName,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
      });
      await newLink.save();
      console.log('[Share] ✅ File uploaded, link ID:', newLink.linkId);
      
      // Log the activity
      try {
        const activityLogger = (await import('../services/activityLogger.js')).default;
        await activityLogger.log({
          type: 'file_uploaded',
          message: `Uploaded file "${fileName}" for sharing`,
          user: 'system',
          metadata: { linkId: newLink.linkId, fileName }
        });
        console.log('[Share] 📝 File upload activity logged');
      } catch (logError) {
        console.error('[Share] ❌ Failed to log activity:', logError);
      }
      
      res.json({ linkId: newLink.linkId });
    } catch (err) {
      console.error('[Share] ❌ Upload error:', err);
      res.status(500).send("Server error");
    }
  }
);

// This becomes "/api/share/:linkId"
router.get("/share/:linkId", async (req, res) => {
  try {
    const link = await ShareLink.findOne({ linkId: req.params.linkId });
    if (!link) {
      return res.status(404).send("Link not found or expired.");
    }
    if (!fs.existsSync(link.filePath)) {
      console.error("File not found on disk:", link.filePath);
      return res.status(404).send("File not found.");
    }
    res.setHeader("Content-Type", link.mimeType);
    res.sendFile(link.filePath);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

// --- Exported Cleanup Function ---
// We export this so server.js can call it on startup.
export async function clearPreviousData() {
  console.log("🔄 Server starting... clearing previous links and files.");
  
  // Clear files
  try {
    if (fs.existsSync(UPLOAD_PATH)) {
      const files = fs.readdirSync(UPLOAD_PATH);
      if (files.length > 0) {
        console.log(`🗑️ Deleting ${files.length} old file(s)...`);
        for (const file of files) {
          fs.unlinkSync(path.join(UPLOAD_PATH, file));
        }
      }
    } else {
      fs.mkdirSync(UPLOAD_PATH);
      console.log("✅ /uploads directory created.");
    }
  } catch (err) {
    console.error("❌ Error clearing /uploads folder:", err);
  }

  // Clear DB
  try {
    const deleteResult = await ShareLink.deleteMany({});
    if (deleteResult.deletedCount > 0) {
      console.log(`🗑️ Cleared ${deleteResult.deletedCount} links from MongoDB.`);
    } else {
      console.log("✅ No previous share links found in MongoDB.");
    }
  } catch (err) {
    console.error("❌ Error clearing ShareLink collection:", err);
  }
}

// --- Export the router as the default export ---
export default router;