import express from "express";
import User, { ROLES } from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { permit, requirePermission } from "../middleware/roles.js";
import bcrypt from "bcrypt";

const router = express.Router();

// Get all users (Admin only)
router.get("/", authenticate, requirePermission("manage_users"), async (req, res) => {
  try {
    const users = await User.find().select("-passwordHash");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
});

// Get current user profile
router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json({
      ...user.toObject(),
      permissions: user.getPermissions()
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch user profile", error: error.message });
  }
});

// Update user role (Admin only)
router.patch("/:id/role", authenticate, requirePermission("manage_users"), async (req, res) => {
  console.log('[Users] 📡 Update role request received for user:', req.params.id);
  try {
    const { role } = req.body;
    console.log('[Users] New role:', role);
    
    if (!Object.values(ROLES).includes(role)) {
      console.log('[Users] ❌ Invalid role:', role);
      return res.status(400).json({ message: "Invalid role" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      console.log('[Users] ❌ User not found:', req.params.id);
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent self-demotion
    if (req.user.id === user._id.toString() && role !== ROLES.ADMIN) {
      console.log('[Users] ❌ Cannot change own role');
      return res.status(400).json({ message: "Cannot change your own role" });
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();
    console.log('[Users] ✅ User role updated:', user.username, 'from', oldRole, 'to', role);

    // Log the activity
    try {
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'user_role_changed',
        message: `Changed role of user "${user.username}" from ${oldRole} to ${role}`,
        user: req.user.username,
        userId: req.user.id,
        metadata: { targetUser: user.username, oldRole, newRole: role }
      });
      console.log('[Users] 📝 Role change activity logged');
    } catch (logError) {
      console.error('[Users] ❌ Failed to log activity:', logError);
    }

    res.json({ 
      message: "User role updated successfully",
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        permissions: user.getPermissions()
      }
    });
  } catch (error) {
    console.error('[Users] ❌ Error updating user role:', error);
    res.status(500).json({ message: "Failed to update user role", error: error.message });
  }
});

// Delete user (Admin only)
router.delete("/:id", authenticate, requirePermission("manage_users"), async (req, res) => {
  console.log('[Users] 📡 Delete user request received for:', req.params.id);
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      console.log('[Users] ❌ User not found:', req.params.id);
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent self-deletion
    if (req.user.id === user._id.toString()) {
      console.log('[Users] ❌ Cannot delete own account');
      return res.status(400).json({ message: "Cannot delete your own account" });
    }

    const deletedUsername = user.username;
    await User.findByIdAndDelete(req.params.id);
    console.log('[Users] ✅ User deleted:', deletedUsername);
    
    // Log the activity
    try {
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'user_deleted',
        message: `Deleted user "${deletedUsername}"`,
        user: req.user.username,
        userId: req.user.id,
        metadata: { deletedUser: deletedUsername }
      });
      console.log('[Users] 📝 User deletion activity logged');
    } catch (logError) {
      console.error('[Users] ❌ Failed to log activity:', logError);
    }
    
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error('[Users] ❌ Error deleting user:', error);
    res.status(500).json({ message: "Failed to delete user", error: error.message });
  }
});

// Update user password (own account or admin)
router.patch("/:id/password", authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // Check if user is updating their own password or is admin
    if (req.user.id !== req.params.id && req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ message: "Forbidden: can only update your own password" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // If updating own password, verify current password
    if (req.user.id === req.params.id) {
      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
    }

    // Hash and update new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.passwordHash = hashedPassword;
    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to update password", error: error.message });
  }
});

export default router;
