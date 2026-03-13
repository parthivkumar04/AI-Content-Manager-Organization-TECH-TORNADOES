import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute({
    children,
    requiredPermissions = [],
    requiredRole = null,
    requireAll = true
}) {
    const { isAuthenticated, hasPermission, hasAnyPermission, hasAllPermissions, hasRole, loading } = useAuth();

    if (loading) {
        return <div className="loading">Loading...</div>;
    }

    if (!isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    // Check role if specified
    if (requiredRole && !hasRole(requiredRole)) {
        return (
            <div className="access-denied">
                <h2>Access Denied</h2>
                <p>You don't have permission to access this page.</p>
                <p>Required role: {requiredRole}</p>
            </div>
        );
    }

    // Check permissions if specified
    if (requiredPermissions.length > 0) {
        const hasAccess = requireAll
            ? hasAllPermissions(requiredPermissions)
            : hasAnyPermission(requiredPermissions);

        if (!hasAccess) {
            return (
                <div className="access-denied">
                    <h2>Access Denied</h2>
                    <p>You don't have permission to access this page.</p>
                    <p>Required permissions: {requiredPermissions.join(", ")}</p>
                </div>
            );
        }
    }

    return children;
}
