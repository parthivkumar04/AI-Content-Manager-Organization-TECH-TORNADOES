import mongoose from "mongoose";

/**
 * Schema for storing user-defined taxonomies
 * Each user has their own taxonomy with custom categories
 */
const taxonomySchema = new mongoose.Schema({
    // User who owns this taxonomy
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true,
        index: true,
    },

    // Categories in the taxonomy
    categories: [{
        id: {
            type: String,
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            default: "",
        },
        keywords: {
            type: [String],
            default: [],
        },
        color: {
            type: String,
            default: "#3b82f6", // Default blue color
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
        updatedAt: {
            type: Date,
            default: Date.now,
        },
    }],

    // Whether this is the default taxonomy
    isDefault: {
        type: Boolean,
        default: false,
    },

    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now,
    },

    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

// Update updatedAt before saving
taxonomySchema.pre("save", function (next) {
    this.updatedAt = Date.now();
    next();
});

// Ensure category IDs are unique within a taxonomy
taxonomySchema.path('categories').validate(function (categories) {
    const ids = categories.map(c => c.id);
    return ids.length === new Set(ids).size;
}, 'Category IDs must be unique within a taxonomy');

// Index for efficient querying
taxonomySchema.index({ userId: 1 });

export default mongoose.model("Taxonomy", taxonomySchema);
