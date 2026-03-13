import React, { useState, useEffect } from "react";
import { getAllUsers, updateUserRole, deleteUser } from "../api/users";
import { useAuth, ROLES } from "../contexts/AuthContext";
import "../styles/UserManagement.css";

export default function UserManagement() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const data = await getAllUsers();
            setUsers(data);
            setError("");
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            await updateUserRole(userId, newRole);
            setSuccess("User role updated successfully");
            fetchUsers();
            setTimeout(() => setSuccess(""), 3000);
        } catch (err) {
            setError(err.message);
            setTimeout(() => setError(""), 3000);
        }
    };

    const handleDeleteUser = async (userId) => {
        if (!window.confirm("Are you sure you want to delete this user?")) {
            return;
        }

        try {
            await deleteUser(userId);
            setSuccess("User deleted successfully");
            fetchUsers();
            setTimeout(() => setSuccess(""), 3000);
        } catch (err) {
            setError(err.message);
            setTimeout(() => setError(""), 3000);
        }
    };

    const getRoleBadgeClass = (role) => {
        switch (role) {
            case ROLES.ADMIN:
                return "role-badge admin";
            case ROLES.POWER_USER:
                return "role-badge power-user";
            case ROLES.VIEWER:
                return "role-badge viewer";
            default:
                return "role-badge";
        }
    };

    if (loading) {
        return <div className="loading">Loading users...</div>;
    }

    return (
        <div className="user-management">
            <h1>User Management</h1>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <div className="users-table-container">
                <table className="users-table">
                    <thead>
                        <tr>
                            <th>Username</th>
                            <th>Role</th>
                            <th>Created</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user._id}>
                                <td>
                                    {user.username}
                                    {user._id === currentUser.id && <span className="current-user-badge"> (You)</span>}
                                </td>
                                <td>
                                    <span className={getRoleBadgeClass(user.role)}>
                                        {user.role.replace("_", " ")}
                                    </span>
                                </td>
                                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                                <td className="actions">
                                    {user._id !== currentUser.id && (
                                        <>
                                            <select
                                                value={user.role}
                                                onChange={(e) => handleRoleChange(user._id, e.target.value)}
                                                className="role-select"
                                            >
                                                <option value={ROLES.ADMIN}>Admin</option>
                                                <option value={ROLES.POWER_USER}>Power User</option>
                                                <option value={ROLES.VIEWER}>Viewer</option>
                                            </select>
                                            <button
                                                onClick={() => handleDeleteUser(user._id)}
                                                className="delete-btn"
                                            >
                                                Delete
                                            </button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="role-info">
                <h3>Role Permissions</h3>
                <div className="role-cards">
                    <div className="role-card">
                        <h4>Admin</h4>
                        <ul>
                            <li>Full system access</li>
                            <li>Create, read, update, delete</li>
                            <li>Manage users</li>
                            <li>Manage settings</li>
                        </ul>
                    </div>
                    <div className="role-card">
                        <h4>Power User</h4>
                        <ul>
                            <li>Create content</li>
                            <li>Read content</li>
                            <li>Update content</li>
                            <li>Cannot delete</li>
                        </ul>
                    </div>
                    <div className="role-card">
                        <h4>Viewer</h4>
                        <ul>
                            <li>Read-only access</li>
                            <li>View all content</li>
                            <li>Cannot modify</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
}
