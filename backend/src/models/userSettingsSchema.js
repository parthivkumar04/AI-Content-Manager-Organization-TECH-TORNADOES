// ============================================
// FILE: src/models/userSettingsSchema.js (CREATE NEW)
// Purpose: Store user settings including current source folder
// ============================================

import mongoose from "mongoose";

const userSettingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
    index: true,
  },
  
  // Current source folder being used
  currentSourceFolder: {
    folderId: String,
    folderPath: String,
    folderName: String,
    lastChanged: Date,
  },
  
  // Embedding settings
  embeddingSettings: {
    autoReindexOnFolderChange: {
      type: Boolean,
      default: true, // Automatically re-index when folder changes
    },
    lastIndexedFolder: String,
    lastIndexedAt: Date,
  },
  
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true
});

// Update timestamp before saving
userSettingsSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("UserSettings", userSettingsSchema);
