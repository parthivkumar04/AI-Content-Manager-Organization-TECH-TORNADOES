import { ROLES, ROLE_PERMISSIONS } from "../models/User.js";

// Role-check middleware factory - checks if user has one of the allowed roles
export const permit = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    console.error('[RBAC] No user found in request');
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  console.log('[RBAC] Checking permissions:', {
    user: req.user.username,
    userRole: req.user.role,
    allowedRoles,
    matches: allowedRoles.includes(req.user.role)
  });
  
  if (!allowedRoles.includes(req.user.role)) {
    console.error('[RBAC] Permission denied:', {
      user: req.user.username,
      userRole: req.user.role,
      required: allowedRoles
    });
    return res.status(403).json({ 
      message: "Forbidden: insufficient permissions",
      required: allowedRoles,
      current: req.user.role,
      hint: "Your role may have been updated. Please log out and log in again to refresh your token."
    });
  }
  
  console.log('[RBAC] Permission granted for', req.user.username);
  next();
};

// Permission-check middleware factory - checks if user has specific permissions
export const requirePermission = (...requiredPermissions) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];
  const hasAllPermissions = requiredPermissions.every(permission => 
    userPermissions.includes(permission)
  );

  if (!hasAllPermissions) {
    return res.status(403).json({ 
      message: "Forbidden: insufficient permissions",
      required: requiredPermissions,
      current: userPermissions
    });
  }

  next();
};

// Middleware to check if user can perform action on resource
export const canModifyResource = (resourceOwnerIdField = "userId") => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Admins can modify anything
  if (req.user.role === ROLES.ADMIN) {
    return next();
  }

  // Check if user owns the resource
  const resourceOwnerId = req.resource?.[resourceOwnerIdField] || req.body?.[resourceOwnerIdField];
  
  if (resourceOwnerId && resourceOwnerId.toString() === req.user.id.toString()) {
    return next();
  }

  return res.status(403).json({ 
    message: "Forbidden: you can only modify your own resources" 
  });
};

// Export roles for use in routes
export { ROLES };
