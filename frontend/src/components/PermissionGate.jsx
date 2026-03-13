import React from "react";
import { useAuth } from "../contexts/AuthContext";

/**
 * Component to conditionally render children based on permissions
 * @param {Object} props
 * @param {string[]} props.permissions - Array of required permissions
 * @param {string} props.role - Required role
 * @param {boolean} props.requireAll - If true, user must have all permissions. If false, any permission is enough
 * @param {React.ReactNode} props.children - Content to render if user has permission
 * @param {React.ReactNode} props.fallback - Content to render if user doesn't have permission
 */
export default function PermissionGate({
    permissions = [],
    role = null,
    requireAll = true,
    children,
    fallback = null
}) {
    const { hasPermission, hasAnyPermission, hasAllPermissions, hasRole } = useAuth();

    // Check role if specified
    if (role && !hasRole(role)) {
        return fallback;
    }

    // Check permissions if specified
    if (permissions.length > 0) {
        const hasAccess = requireAll
            ? hasAllPermissions(permissions)
            : hasAnyPermission(permissions);

        if (!hasAccess) {
            return fallback;
        }
    }

    return children;
}

/**
 * Component to show content only to admins
 */
export function AdminOnly({ children, fallback = null }) {
    const { isAdmin } = useAuth();
    return isAdmin() ? children : fallback;
}

/**
 * Component to show content to power users and admins
 */
export function PowerUserOnly({ children, fallback = null }) {
    const { isPowerUser } = useAuth();
    return isPowerUser() ? children : fallback;
}

/**
 * Component to show content only to viewers
 */
export function ViewerOnly({ children, fallback = null }) {
    const { isViewer } = useAuth();
    return isViewer() ? children : fallback;
}

/**
 * Component to show content based on specific permission
 */
export function Can({ do: permission, children, fallback = null }) {
    const { hasPermission } = useAuth();
    return hasPermission(permission) ? children : fallback;
}
