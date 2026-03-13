import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export const ROLES = {
    ADMIN: "admin",
    POWER_USER: "power_user",
    VIEWER: "viewer",
};

export const PERMISSIONS = {
    CREATE: "create",
    READ: "read",
    UPDATE: "update",
    DELETE: "delete",
    MANAGE_USERS: "manage_users",
    MANAGE_SETTINGS: "manage_settings",
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for existing auth on mount
        const token = localStorage.getItem("authToken");
        const savedUser = localStorage.getItem("user");

        if (token && savedUser) {
            try {
                const userData = JSON.parse(savedUser);
                setUser(userData);
                setIsAuthenticated(true);
            } catch (error) {
                console.error("Failed to parse user data:", error);
                logout();
            }
        }
        setLoading(false);
    }, []);

    const login = (userData, token) => {
        localStorage.setItem("authToken", token);
        localStorage.setItem("user", JSON.stringify(userData));
        localStorage.setItem("authUser", userData.username);
        setUser(userData);
        setIsAuthenticated(true);
    };

    const logout = () => {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");
        localStorage.removeItem("authUser");
        setUser(null);
        setIsAuthenticated(false);
    };

    const updateUser = (userData) => {
        localStorage.setItem("user", JSON.stringify(userData));
        setUser(userData);
    };

    // Permission checking functions
    const hasPermission = (permission) => {
        if (!user || !user.permissions) {return false;}
        return user.permissions.includes(permission);
    };

    const hasAnyPermission = (permissions) => {
        if (!user || !user.permissions) {return false;}
        return permissions.some(permission => user.permissions.includes(permission));
    };

    const hasAllPermissions = (permissions) => {
        if (!user || !user.permissions) {return false;}
        return permissions.every(permission => user.permissions.includes(permission));
    };

    const hasRole = (role) => {
        return user?.role === role;
    };

    const isAdmin = () => hasRole(ROLES.ADMIN);
    const isPowerUser = () => hasRole(ROLES.POWER_USER) || hasRole(ROLES.ADMIN);
    const isViewer = () => hasRole(ROLES.VIEWER);

    // CRUD permission checks
    const can = {
        create: () => hasPermission(PERMISSIONS.CREATE),
        read: () => hasPermission(PERMISSIONS.READ),
        update: () => hasPermission(PERMISSIONS.UPDATE),
        delete: () => hasPermission(PERMISSIONS.DELETE),
        manageUsers: () => hasPermission(PERMISSIONS.MANAGE_USERS),
        manageSettings: () => hasPermission(PERMISSIONS.MANAGE_SETTINGS),
    };

    const value = {
        user,
        isAuthenticated,
        loading,
        login,
        logout,
        updateUser,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
        hasRole,
        isAdmin,
        isPowerUser,
        isViewer,
        can,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
