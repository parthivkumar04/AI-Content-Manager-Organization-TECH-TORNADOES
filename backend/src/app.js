import express from "express";
import cors from "cors";

// === Route Imports ===
import authRoutes from "./routes/auth.js";
import usersRoutes from "./routes/users.js";
import semanticSearchRoutes from "./routes/semanticSearchRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import shareRoutes from "./routes/share.js";
import taxonomyRoutes from "./routes/taxonomyRoutes.js";
import classificationRoutes from "./routes/classificationRoutes.js";
import cloudRoutes from "./routes/cloud.js";    // <-- Your cloud feature
import adminRoutes from "./routes/admin.js";    // <-- Admin console routes
import activitiesRoutes from "./routes/activities.js"; // <-- Activity logging

// === Middleware ===
import { authenticate } from "./middleware/auth.js";
import { permit } from "./middleware/roles.js";

const app = express();

// === Global Middleware ===
app.use(cors());
app.use(express.json());

// === API Routes ===

// Auth
app.use("/api/auth", authRoutes);

// Users Management
app.use("/api/users", usersRoutes);

// Semantic Search
app.use("/api/semantic-search", semanticSearchRoutes);

// Feedback
app.use("/api/feedback", feedbackRoutes);

// Taxonomy (categories)
app.use("/api/taxonomy", taxonomyRoutes);

// Document Classification
app.use("/api/classification", classificationRoutes);

// Cloud Storage (Google Drive / OneDrive etc.)
app.use("/api/cloud", cloudRoutes);

// Share Routes (upload/share files)
app.use("/api", shareRoutes);

// Admin Console Routes (RBAC protected)
app.use("/api/admin", adminRoutes);

// Activity Logging Routes
app.use("/api/activities", activitiesRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("AI-CMO Backend running ✅");
});

export default app;
