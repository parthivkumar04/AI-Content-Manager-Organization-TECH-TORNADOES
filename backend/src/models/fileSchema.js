// ============================================
// FILE: src/models/fileSchema.js (CREATE NEW)
// Purpose: Track all discovered files and their processing status
// ============================================

import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  path: {
    type: String,
    required: true,
    index: true
  },
  
  fileName: {
    type: String,
    required: true,
    index: true
  },
  
  fileType: {
    type: String,
    required: true,
    index: true
  },
  
  size: {
    type: Number,
    required: true
  },
  
  hash: {
    type: String,
    required: true,
    index: true
  },
  
  modifiedAt: {
    type: Date,
    required: true
  },
  
  status: {
    type: String,
    enum: ['pending', 'processing', 'indexed', 'failed'],
    default: 'pending',
    index: true
  },
  
  textContent: String,
  
  metadata: {
    wordCount: Number,
    language: String,
    extractedAt: Date
  },
  
  error: String,
  
  hasEmbedding: {
    type: Boolean,
    default: false,
    index: true
  }
  
}, {
  timestamps: true
});

// Compound indexes for efficient queries
fileSchema.index({ userId: 1, status: 1 });
fileSchema.index({ userId: 1, fileType: 1 });
fileSchema.index({ hash: 1, modifiedAt: 1 });
fileSchema.index({ userId: 1, hasEmbedding: 1 });

// Check if file needs re-indexing (hash or modifiedAt changed)
fileSchema.methods.needsReindexing = function(newHash, newModifiedAt) {
  return this.hash !== newHash || 
         this.modifiedAt.getTime() !== newModifiedAt.getTime();
};

export default mongoose.model('File', fileSchema);
