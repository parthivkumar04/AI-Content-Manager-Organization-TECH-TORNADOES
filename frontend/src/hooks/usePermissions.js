import { useAuth } from "../contexts/AuthContext";

/**
 * Custom hook for permission checking
 * Provides convenient methods to check user permissions
 */
export function usePermissions() {
  const auth = useAuth();

  return {
    // Permission checks
    hasPermission: auth.hasPermission,
    hasAnyPermission: auth.hasAnyPermission,
    hasAllPermissions: auth.hasAllPermissions,
    
    // Role checks
    hasRole: auth.hasRole,
    isAdmin: auth.isAdmin,
    isPowerUser: auth.isPowerUser,
    isViewer: auth.isViewer,
    
    // CRUD checks
    canCreate: auth.can.create,
    canRead: auth.can.read,
    canUpdate: auth.can.update,
    canDelete: auth.can.delete,
    canManageUsers: auth.can.manageUsers,
    canManageSettings: auth.can.manageSettings,
    
    // User info
    user: auth.user,
    role: auth.user?.role,
    permissions: auth.user?.permissions || [],
  };
}
