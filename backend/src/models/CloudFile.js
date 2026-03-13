import mongoose from 'mongoose';

const cloudFileSchema = new mongoose.Schema({
    sourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CloudSource',
        required: true,
        index: true,
    },
    provider: {
        type: String,
        enum: ['google_drive'],
        default: 'google_drive',
        index: true,
    },
    fileId: {
        type: String,
        required: true,
        index: true,
    },
    name: {
        type: String,
        required: true,
        index: true,
    },
    mimeType: {
        type: String,
        required: true,
        index: true,
    },
    size: {
        type: Number,
        default: 0,
    },
    modifiedTime: {
        type: Date,
        required: true,
        index: true,
    },
    md5Checksum: {
        type: String,
    },
    webViewLink: {
        type: String,
    },
    parents: {
        type: [String],
        default: [],
    },
    deleted: {
        type: Boolean,
        default: false,
        index: true,
    },
    deletedAt: Date,
}, {
    timestamps: true,
});

cloudFileSchema.index({ sourceId: 1, fileId: 1 }, { unique: true });

export default mongoose.model('CloudFile', cloudFileSchema);
