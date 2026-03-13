import React from "react";
import { usePermissions } from "../hooks/usePermissions";
import PermissionGate, { AdminOnly, PowerUserOnly, Can } from "./PermissionGate";
import { PERMISSIONS } from "../contexts/AuthContext";

/**
 * Example component demonstrating RBAC usage
 * This shows various ways to implement role-based access control
 */
export default function RBACExample() {
    const {
        canCreate,
        canUpdate,
        canDelete,
        isAdmin,
        isPowerUser,
        role,
        permissions
    } = usePermissions();

    return (
        <div className="rbac-example">
            <h2>RBAC Example Component</h2>

            {/* Display current user role and permissions */}
            <div className="user-info">
                <p><strong>Your Role:</strong> {role}</p>
                <p><strong>Your Permissions:</strong> {permissions.join(", ")}</p>
            </div>

            {/* Example 1: Using permission hooks */}
            <div className="example-section">
                <h3>Example 1: Using Permission Hooks</h3>
                {canCreate() && (
                    <button className="btn-create">Create New Item</button>
                )}
                {canUpdate() && (
                    <button className="btn-update">Update Item</button>
                )}
                {canDelete() && (
                    <button className="btn-delete">Delete Item</button>
                )}
            </div>

            {/* Example 2: Using PermissionGate component */}
            <div className="example-section">
                <h3>Example 2: Using PermissionGate Component</h3>
                <PermissionGate permissions={[PERMISSIONS.CREATE]}>
                    <button className="btn-create">Create (via PermissionGate)</button>
                </PermissionGate>

                <PermissionGate
                    permissions={[PERMISSIONS.UPDATE]}
                    fallback={<span className="disabled">Update (No Permission)</span>}
                >
                    <button className="btn-update">Update (via PermissionGate)</button>
                </PermissionGate>
            </div>

            {/* Example 3: Using role-specific components */}
            <div className="example-section">
                <h3>Example 3: Using Role-Specific Components</h3>
                <AdminOnly>
                    <div className="admin-panel">
                        <h4>Admin Panel</h4>
                        <p>This is only visible to admins</p>
                        <button>Manage Users</button>
                        <button>System Settings</button>
                    </div>
                </AdminOnly>

                <PowerUserOnly>
                    <div className="power-user-panel">
                        <h4>Power User Features</h4>
                        <p>This is visible to power users and admins</p>
                        <button>Advanced Features</button>
                    </div>
                </PowerUserOnly>
            </div>

            {/* Example 4: Using Can component for specific permissions */}
            <div className="example-section">
                <h3>Example 4: Using Can Component</h3>
                <Can do={PERMISSIONS.DELETE}>
                    <button className="btn-delete">Delete (via Can)</button>
                </Can>

                <Can
                    do={PERMISSIONS.MANAGE_USERS}
                    fallback={<span className="disabled">User Management (Admin Only)</span>}
                >
                    <button>Manage Users (via Can)</button>
                </Can>
            </div>

            {/* Example 5: Conditional rendering with role checks */}
            <div className="example-section">
                <h3>Example 5: Conditional Rendering</h3>
                {isAdmin() ? (
                    <div className="admin-message">
                        <p>✅ You have full administrative access</p>
                    </div>
                ) : isPowerUser() ? (
                    <div className="power-user-message">
                        <p>✅ You have power user access (create, read, update)</p>
                    </div>
                ) : (
                    <div className="viewer-message">
                        <p>ℹ️ You have read-only access</p>
                    </div>
                )}
            </div>

            {/* Example 6: Disabled buttons for viewers */}
            <div className="example-section">
                <h3>Example 6: Disabled Buttons</h3>
                <button
                    disabled={!canCreate()}
                    className="btn-create"
                    title={!canCreate() ? "You don't have permission to create" : ""}
                >
                    Create Item
                </button>
                <button
                    disabled={!canUpdate()}
                    className="btn-update"
                    title={!canUpdate() ? "You don't have permission to update" : ""}
                >
                    Update Item
                </button>
                <button
                    disabled={!canDelete()}
                    className="btn-delete"
                    title={!canDelete() ? "You don't have permission to delete" : ""}
                >
                    Delete Item
                </button>
            </div>
        </div>
    );
}
