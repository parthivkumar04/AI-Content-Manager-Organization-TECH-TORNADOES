import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: [
      'source_added',
      'source_deleted',
      'source_updated',
      'file_uploaded',
      'file_deleted',
      'user_login',
      'user_logout',
      'user_created',
      'user_deleted',
      'user_role_changed',
      'settings_changed',
      'connector_tested',
      'connector_restarted',
      'model_reloaded',
      'index_rebuilt',
      'other'
    ]
  },
  message: {
    type: String,
    required: true
  },
  user: {
    type: String,
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

// Index for faster queries
activitySchema.index({ timestamp: -1 });
activitySchema.index({ type: 1 });
activitySchema.index({ user: 1 });

export default mongoose.model('Activity', activitySchema);
