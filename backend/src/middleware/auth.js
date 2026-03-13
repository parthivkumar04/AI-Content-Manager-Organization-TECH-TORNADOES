import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export const authenticate = (req, res, next) => {
  console.log('[AUTH] Authenticating request to:', req.path);
  
  const authHeader = req.headers.authorization || req.headers.Authorization;
  
  if (!authHeader) {
    console.error('[AUTH] No authorization header found');
    return res.status(401).json({ 
      message: "Unauthorized",
      error: "No authorization header provided"
    });
  }
  
  if (!authHeader.startsWith("Bearer ")) {
    console.error('[AUTH] Invalid authorization header format:', authHeader.substring(0, 20));
    return res.status(401).json({ 
      message: "Unauthorized",
      error: "Authorization header must start with 'Bearer '"
    });
  }

  const token = authHeader.split(" ")[1];
  
  if (!token) {
    console.error('[AUTH] No token found after Bearer');
    return res.status(401).json({ 
      message: "Unauthorized",
      error: "No token provided"
    });
  }
  
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[AUTH] Token verified successfully:', {
      username: payload.username,
      role: payload.role,
      id: payload.id
    });
    
    // attach minimal user info to request
    req.user = { id: payload.id, username: payload.username, role: payload.role };
    next();
  } catch (err) {
    console.error('[AUTH] Token verification failed:', err.message);
    return res.status(403).json({ 
      message: "Invalid or expired token",
      error: err.message
    });
  }
};
