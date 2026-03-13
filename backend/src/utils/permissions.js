import { ROLES, ROLE_PERMISSIONS } from "../models/User.js";

// Re-export ROLES for convenience
export { ROLES, ROLE_PERMISSIONS };

/**
 * Check if a user has a specific permission
 * @param {Object} user - User object with role property
 * @param {string} permission - Permission to check
 * @returns {boolean}
 */
export function hasPermission(user, permission) {
  if (!user || !user.role) {return false;}
  const permissions = ROLE_PERMISSIONS[user.role] || [];
  return permissions.includes(permission);
}

/**
 * Check if a user has any of the specified permissions
 * @param {Object} user - User object with role property
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAnyPermission(user, permissions) {
  if (!user || !user.role) {return false;}
  const userPermissions = ROLE_PERMISSIONS[user.role] || [];
  return permissions.some(permission => userPermissions.includes(permission));
}

/**
 * Check if a user has all of the specified permissions
 * @param {Object} user - User object with role property
 * @param {string[]} permissions - Array of permissions to check
 * @returns {boolean}
 */
export function hasAllPermissions(user, permissions) {
  if (!user || !user.role) {return false;}
  const userPermissions = ROLE_PERMISSIONS[user.role] || [];
  return permissions.every(permission => userPermissions.includes(permission));
}

/**
 * Get all permissions for a user
 * @param {Object} user - User object with role property
 * @returns {string[]}
 */
export function getUserPermissions(user) {
  if (!user || !user.role) {return [];}
  return ROLE_PERMISSIONS[user.role] || [];
}

/**
 * Check if user can perform CRUD operations
 */
export const can = {
  create: (user) => hasPermission(user, "create"),
  read: (user) => hasPermission(user, "read"),
  update: (user) => hasPermission(user, "update"),
  delete: (user) => hasPermission(user, "delete"),
  manageUsers: (user) => hasPermission(user, "manage_users"),
  manageSettings: (user) => hasPermission(user, "manage_settings"),
};

/**
 * Check if user is admin
 */
export function isAdmin(user) {
  return user?.role === ROLES.ADMIN;
}

/**
 * Check if user is power user or higher
 */
export function isPowerUser(user) {
  return user?.role === ROLES.ADMIN || user?.role === ROLES.POWER_USER;
}

/**
 * Check if user owns a resource or is admin
 */
export function canModify(user, resourceOwnerId) {
  if (!user) {return false;}
  if (user.role === ROLES.ADMIN) {return true;}
  return user.id === resourceOwnerId || user.id === resourceOwnerId?.toString();
}
