import mongoose from "mongoose";

/**
 * Schema for storing document embeddings for semantic search
 * Each document's text content is converted to a vector representation
 * that enables similarity-based search
 */
const embeddingSchema = new mongoose.Schema({
  // Reference to the original document (can be ObjectId or filename string for local files)
  documentId: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    index: true,
  },
  
  // Vector representation of the document (typically 384 or 768 dimensions)
  embedding: {
    type: [Number],
    required: true,
  },
  
  // Extracted text content used to generate the embedding
  textContent: {
    type: String,
    required: true,
  },
  
  // Additional metadata for filtering and context
  metadata: {
    fileName: String,
    fileType: String,
    fileSize: Number,
    category: String,
    tags: [String],
    language: String,
    sourceFolderPath: String, // NEW: Track which folder this embedding came from
  },
  
  // NEW: Source folder identifier for filtering
  sourceFolderId: {
    type: String,
    index: true,
  },
  
  // User who owns this document
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  
  // Timestamps for tracking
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

// Update the updatedAt timestamp before saving
embeddingSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

// Index for efficient querying by user and document
embeddingSchema.index({ userId: 1, documentId: 1 });
// NEW: Index for filtering by source folder
embeddingSchema.index({ userId: 1, sourceFolderId: 1 });

export default mongoose.model("Embedding", embeddingSchema);
