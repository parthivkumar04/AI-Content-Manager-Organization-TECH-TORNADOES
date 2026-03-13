import dotenv from "dotenv";
import mongoose from "mongoose";

import app from "./app.js"; // <-- app.js contains all express routes
import { ensureAdminExists } from "./utils/ensureAdmin.js";
import { clearPreviousData } from "./routes/share.js";
import CloudSource from "./models/CloudSource.js";

dotenv.config();

const PORT = process.env.PORT || 5050;

async function start() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Ensure main admin exists
    await ensureAdminExists();

    // Drop and recreate CloudSource indexes to fix duplicate warning
    try {
      await CloudSource.collection.dropIndexes();
      await CloudSource.createIndexes();
      console.log("✅ CloudSource indexes recreated");
    } catch (err) {
      console.log("ℹ️  CloudSource indexes: ", err.message);
    }

    // (Your branch feature) Debug log for CloudSource schema
    const userIdPath = CloudSource.schema.path("userId");
    console.log(
      "🔍 CloudSource.userId schema type:",
      userIdPath.instance,
      "options:",
      userIdPath.options
    );

    // Clear old shared files/links before startup
    await clearPreviousData();

    // Start the server
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log("✨ All share links and files have been reset.");
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
}

// Start server normally, but NOT during tests
if (process.env.NODE_ENV !== "test") {
  start();
}

export default app;
