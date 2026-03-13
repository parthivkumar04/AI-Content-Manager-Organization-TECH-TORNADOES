import mongoose from "mongoose";
import dotenv from "dotenv";
import User, { ROLES } from "../models/User.js";

dotenv.config();

/**
 * Migration script to update existing user roles
 * Converts old "normal" role to new "viewer" role
 */
async function migrateRoles() {
  try {
    console.log("🔄 Starting role migration...");
    
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to database");

    // Update "normal" users to "viewer"
    const normalUsers = await User.updateMany(
      { role: "normal" },
      { $set: { role: ROLES.VIEWER } }
    );
    console.log(`✅ Updated ${normalUsers.modifiedCount} "normal" users to "viewer"`);

    // Ensure admin users are correctly set
    const adminUsers = await User.updateMany(
      { role: "admin" },
      { $set: { role: ROLES.ADMIN } }
    );
    console.log(`✅ Verified ${adminUsers.matchedCount} admin users`);

    // Count users by role
    const adminCount = await User.countDocuments({ role: ROLES.ADMIN });
    const powerUserCount = await User.countDocuments({ role: ROLES.POWER_USER });
    const viewerCount = await User.countDocuments({ role: ROLES.VIEWER });

    console.log("\n📊 Current user distribution:");
    console.log(`   Admins: ${adminCount}`);
    console.log(`   Power Users: ${powerUserCount}`);
    console.log(`   Viewers: ${viewerCount}`);
    console.log(`   Total: ${adminCount + powerUserCount + viewerCount}`);

    // Check for any users with invalid roles
    const invalidRoles = await User.find({
      role: { $nin: Object.values(ROLES) }
    });

    if (invalidRoles.length > 0) {
      console.log("\n⚠️  Found users with invalid roles:");
      invalidRoles.forEach(user => {
        console.log(`   - ${user.username}: ${user.role}`);
      });
      console.log("   Please update these manually or run the migration again.");
    } else {
      console.log("\n✅ All users have valid roles");
    }

    console.log("\n✅ Migration completed successfully!");
    
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("👋 Disconnected from database");
    process.exit(0);
  }
}

// Run migration
migrateRoles();
