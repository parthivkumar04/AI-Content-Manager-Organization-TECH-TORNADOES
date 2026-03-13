import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import User, { ROLES } from "../models/User.js";

dotenv.config();
const router = express.Router();
const SALT_ROUNDS = 10;

// signup (create normal user)
router.post("/signup", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "username and password required" });
    }

    // Validate username length
    if (username.length < 3) {
      return res.status(400).json({ message: "Username must be at least 3 characters" });
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({ message: "username already exists" });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = new User({ username, passwordHash, role: ROLES.VIEWER });
    await user.save();

    return res.status(201).json({
      message: "User created",
      user: { 
        id: user._id, 
        username: user.username, 
        role: user.role,
        permissions: user.getPermissions()
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
});

// login
router.post("/login", async (req, res) => {
  console.log('[Auth] 📡 Login request received');
  try {
    const { username, password } = req.body;
    console.log('[Auth] Login attempt for username:', username);
    
    if (!username || !password) {
      console.log('[Auth] ❌ Missing username or password');
      return res.status(400).json({ message: "username and password required" });
    }

    const user = await User.findOne({ username });
    if (!user) {
      console.log('[Auth] ❌ User not found:', username);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    console.log('[Auth] User found, verifying password...');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      console.log('[Auth] ❌ Invalid password for user:', username);
      return res.status(401).json({ message: "Invalid credentials" });
    }

    console.log('[Auth] ✅ Password verified, generating token...');
    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
    console.log('[Auth] ✅ Token generated for user:', username, 'with role:', user.role);

    // Log the login activity
    try {
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'user_login',
        message: `User ${username} logged in`,
        user: username,
        userId: user._id
      });
      console.log('[Auth] 📝 Login activity logged for:', username);
    } catch (logError) {
      console.error('[Auth] ❌ Failed to log activity:', logError);
      // Don't fail the login if logging fails
    }

    console.log('[Auth] ✅ Login successful for:', username);
    return res.json({
      token,
      user: { 
        id: user._id, 
        username: user.username, 
        role: user.role,
        permissions: user.getPermissions()
      }
    });
  } catch (err) {
    console.error('[Auth] ❌ Login error:', err);
    return res.status(500).json({ message: "Server error" });
  }
});

// logout (client-side, but we can add a token blacklist endpoint if needed)
router.post("/logout", async (req, res) => {
  console.log('[Auth] 📡 Logout request received');
  
  // In a stateless JWT system, logout is handled client-side by removing the token
  // This endpoint can be used for token blacklisting if needed in the future
  
  // Log the logout activity if user info is available
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    console.log('[Auth] Checking auth header for logout logging...');
    
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      console.log('[Auth] ✅ Token verified for user:', payload.username);
      
      const activityLogger = (await import('../services/activityLogger.js')).default;
      await activityLogger.log({
        type: 'user_logout',
        message: `User ${payload.username} logged out`,
        user: payload.username,
        userId: payload.id
      });
      console.log('[Auth] 📝 Logout activity logged for:', payload.username);
    } else {
      console.log('[Auth] ⚠️ No valid auth header found for logout logging');
    }
  } catch (logError) {
    console.error('[Auth] ❌ Failed to log logout activity:', logError);
    // Don't fail the logout if logging fails
  }
  
  console.log('[Auth] ✅ Logout successful');
  return res.json({ message: "Logged out successfully" });
});

export default router;
