import mongoose from "mongoose";

/**
 * Schema for storing document metadata
 * This represents the actual files/documents in the system
 */
const documentSchema = new mongoose.Schema({
  // User who owns this document
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },

  // File information
  fileName: {
    type: String,
    required: true,
  },

  fileType: {
    type: String,
    required: true,
  },

  fileSize: {
    type: Number,
    required: true,
  },

  // File storage path or URL
  filePath: {
    type: String,
    required: true,
  },

  // Extracted text content from the file
  textContent: {
    type: String,
    default: "",
  },

  // AI-generated category
  category: {
    type: String,
    default: "Uncategorized",
  },

  // Classification metadata (optional, for auto-classification feature)
  classificationMetadata: {
    confidence: Number,        // 0-1 confidence score
    suggestedCategories: [{    // Alternative suggestions
      category: String,
      confidence: Number
    }],
    isUserVerified: Boolean,   // True if manually set by user
    classifiedAt: Date,
    lastClassifiedAt: Date
  },

  // Tags for organization
  tags: {
    type: [String],
    default: [],
  },

  // Language detection
  language: {
    type: String,
    default: "en",
  },

  // Search optimization
  searchableText: {
    type: String,
    index: "text", // MongoDB text index for traditional search
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },

  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Update searchableText and updatedAt before saving
documentSchema.pre("save", function (next) {
  this.searchableText = `${this.fileName} ${this.textContent} ${this.category} ${this.tags.join(" ")}`;
  this.updatedAt = Date.now();
  next();
});

// Indexes for efficient querying
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, category: 1 });

export default mongoose.model("Document", documentSchema);
