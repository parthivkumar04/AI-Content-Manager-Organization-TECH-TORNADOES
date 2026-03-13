import mongoose from 'mongoose';

const cloudSourceSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
  },
  provider: {
    type: String,
    enum: ['google_drive'],
    default: 'google_drive',
  },
  name: {
    type: String,
    default: 'Google Drive',
  },
  accessToken: {
    type: String,
    required: true,
  },
  refreshToken: {
    type: String,
  },
  folderId: {
    type: String,
    default: 'root',
  },
  folderName: {
    type: String,
    default: 'My Drive',
  },
  fileCount: {
    type: Number,
    default: 0,
  },
  connected: {
    type: Boolean,
    default: true,
  },
  // Incremental sync tracking
  lastSyncAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

export default mongoose.model('CloudSource', cloudSourceSchema);
