import mongoose from 'mongoose';

const ConnectorHealthSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  type: { type: String, required: true },
  status: { type: String, enum: ['active', 'inactive', 'error'], default: 'inactive' },
  lastConnection: { type: Date },
  errorMessage: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { _id: false });

const ModelHealthSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  version: { type: String },
  status: { type: String, enum: ['loaded', 'loading', 'failed', 'not_loaded'], default: 'not_loaded' },
  memoryUsage: { type: Number, default: 0 },
  avgResponseTime: { type: Number, default: 0 },
  lastInference: { type: Date },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { _id: false });

const IndexHealthSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  collection: { type: String, required: true },
  fragmentationPercent: { type: Number, default: 0 },
  lastRebuild: { type: Date },
  usageCount: { type: Number, default: 0 },
  status: { type: String, enum: ['healthy', 'needs_attention'], default: 'healthy' }
}, { _id: false });

const SystemHealthSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  status: { type: String, enum: ['healthy', 'warning', 'critical'], default: 'healthy' },
  healthScore: { type: Number, min: 0, max: 100, default: 100 },
  connectors: [ConnectorHealthSchema],
  models: [ModelHealthSchema],
  indexes: [IndexHealthSchema]
}, {
  timestamps: true
});

// Keep only last 100 health records
SystemHealthSchema.pre('save', async function() {
  const count = await this.constructor.countDocuments();
  if (count > 100) {
    const oldestRecords = await this.constructor.find()
      .sort({ timestamp: 1 })
      .limit(count - 100);
    await this.constructor.deleteMany({ 
      _id: { $in: oldestRecords.map(r => r._id) } 
    });
  }
});

export default mongoose.model('SystemHealth', SystemHealthSchema);
