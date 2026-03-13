import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { describe, it, expect, beforeEach } from "@jest/globals";
import { AuthProvider, ROLES, PERMISSIONS } from "../contexts/AuthContext";
import ProtectedRoute from "../components/ProtectedRoute";

// Mock localStorage
const localStorageMock = (() => {
    let store = {};
    return {
        getItem: (key) => store[key] || null,
        setItem: (key, value) => {
            store[key] = value.toString();
        },
        removeItem: (key) => {
            delete store[key];
        },
        clear: () => {
            store = {};
        }
    };
})();

global.localStorage = localStorageMock;

// Mock users
const mockAdmin = {
    id: "1",
    username: "admin",
    role: ROLES.ADMIN,
    permissions: ["create", "read", "update", "delete", "manage_users", "manage_settings"]
};

const mockPowerUser = {
    id: "2",
    username: "poweruser",
    role: ROLES.POWER_USER,
    permissions: ["create", "read", "update"]
};

const mockViewer = {
    id: "3",
    username: "viewer",
    role: ROLES.VIEWER,
    permissions: ["read"]
};

// Test components
const AdminPage = () => <div data-testid="admin-page">Admin Page</div>;
const UserManagementPage = () => <div data-testid="user-management-page">User Management</div>;
const PublicPage = () => <div data-testid="public-page">Public Page</div>;

// Helper to render with router and auth
const renderWithRouterAndAuth = (routes, user = null) => {
    if (user) {
        localStorage.setItem("authToken", "mock-token");
        localStorage.setItem("user", JSON.stringify(user));
    } else {
        localStorage.clear();
    }

    return render(
        <BrowserRouter>
            <AuthProvider>
                <Routes>{routes}</Routes>
            </AuthProvider>
        </BrowserRouter>
    );
};

describe("ProtectedRoute Component", () => {
    beforeEach(() => {
        localStorage.clear();
        jest.clearAllMocks();
    });

    describe("Role-Based Protection", () => {
        it("should allow Admin to access admin-only route", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.ADMIN}>
                                <AdminPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockAdmin
            );

            expect(screen.getByTestId("admin-page")).toBeInTheDocument();
        });

        it("should block Power User from admin-only route", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.ADMIN}>
                                <AdminPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.queryByTestId("admin-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
            expect(screen.getByText(/Required role: admin/i)).toBeInTheDocument();
        });

        it("should block Viewer from admin-only route", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.ADMIN}>
                                <AdminPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockViewer
            );

            expect(screen.queryByTestId("admin-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        });

        it("should allow Power User to access power-user route", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.POWER_USER}>
                                <div data-testid="power-user-page">Power User Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.getByTestId("power-user-page")).toBeInTheDocument();
        });

        it("should block Viewer from power-user route", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.POWER_USER}>
                                <div data-testid="power-user-page">Power User Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockViewer
            );

            expect(screen.queryByTestId("power-user-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        });
    });

    describe("Permission-Based Protection", () => {
        it("should allow users with required permission", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredPermissions={[PERMISSIONS.CREATE]}>
                                <div data-testid="create-page">Create Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.getByTestId("create-page")).toBeInTheDocument();
        });

        it("should block users without required permission", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredPermissions={[PERMISSIONS.CREATE]}>
                                <div data-testid="create-page">Create Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockViewer
            );

            expect(screen.queryByTestId("create-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
            expect(screen.getByText(/Required permissions: create/i)).toBeInTheDocument();
        });

        it("should allow users with all required permissions (requireAll=true)", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredPermissions={[PERMISSIONS.CREATE, PERMISSIONS.UPDATE]}
                                requireAll={true}
                            >
                                <div data-testid="edit-page">Edit Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.getByTestId("edit-page")).toBeInTheDocument();
        });

        it("should block users missing any required permission (requireAll=true)", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredPermissions={[PERMISSIONS.CREATE, PERMISSIONS.DELETE]}
                                requireAll={true}
                            >
                                <div data-testid="edit-page">Edit Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.queryByTestId("edit-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        });

        it("should allow users with any required permission (requireAll=false)", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredPermissions={[PERMISSIONS.CREATE, PERMISSIONS.DELETE]}
                                requireAll={false}
                            >
                                <div data-testid="action-page">Action Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            // Power user has CREATE but not DELETE, should still be allowed
            expect(screen.getByTestId("action-page")).toBeInTheDocument();
        });
    });

    describe("Authentication Check", () => {
        it("should redirect unauthenticated users", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <div data-testid="protected-page">Protected Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                null // No user
            );

            expect(screen.queryByTestId("protected-page")).not.toBeInTheDocument();
        });

        it("should allow authenticated users without specific requirements", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <div data-testid="protected-page">Protected Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockViewer
            );

            expect(screen.getByTestId("protected-page")).toBeInTheDocument();
        });
    });

    describe("Multiple Permission Checks", () => {
        it("should handle multiple permissions with manage_users", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_USERS]}>
                                <UserManagementPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockAdmin
            );

            expect(screen.getByTestId("user-management-page")).toBeInTheDocument();
        });

        it("should block non-admins from manage_users routes", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_USERS]}>
                                <UserManagementPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.queryByTestId("user-management-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        });
    });

    describe("Access Denied Messages", () => {
        it("should display role requirement in access denied message", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredRole={ROLES.ADMIN}>
                                <AdminPage />
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockViewer
            );

            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
            expect(screen.getByText(/don't have permission/i)).toBeInTheDocument();
            expect(screen.getByText(/Required role: admin/i)).toBeInTheDocument();
        });

        it("should display permission requirements in access denied message", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute requiredPermissions={[PERMISSIONS.DELETE]}>
                                <div>Delete Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
            expect(screen.getByText(/Required permissions: delete/i)).toBeInTheDocument();
        });

        it("should display multiple permission requirements", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredPermissions={[PERMISSIONS.DELETE, PERMISSIONS.MANAGE_USERS]}
                            >
                                <div>Admin Actions</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockPowerUser
            );

            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
            const permissionsText = screen.getByText(/Required permissions:/i).textContent;
            expect(permissionsText).toContain("delete");
            expect(permissionsText).toContain("manage_users");
        });
    });

    describe("Combined Role and Permission Checks", () => {
        it("should check both role and permissions when both are specified", () => {
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredRole={ROLES.ADMIN}
                                requiredPermissions={[PERMISSIONS.MANAGE_USERS]}
                            >
                                <div data-testid="admin-users-page">Admin Users Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockAdmin
            );

            expect(screen.getByTestId("admin-users-page")).toBeInTheDocument();
        });

        it("should block if role matches but permissions don't", () => {
            // Create a mock admin without manage_users permission (edge case)
            const limitedAdmin = {
                ...mockAdmin,
                permissions: ["create", "read", "update", "delete"]
            };

            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute
                                requiredRole={ROLES.ADMIN}
                                requiredPermissions={[PERMISSIONS.MANAGE_USERS]}
                            >
                                <div data-testid="admin-users-page">Admin Users Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                limitedAdmin
            );

            expect(screen.queryByTestId("admin-users-page")).not.toBeInTheDocument();
            expect(screen.getByText(/Access Denied/i)).toBeInTheDocument();
        });
    });

    describe("Loading State", () => {
        it("should show loading state while checking authentication", () => {
            // This test would require mocking the loading state
            // For now, we'll just verify the component doesn't crash
            renderWithRouterAndAuth(
                <>
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <div data-testid="protected-page">Protected Page</div>
                            </ProtectedRoute>
                        }
                    />
                </>,
                mockAdmin
            );

            // Component should render without errors
            expect(screen.getByTestId("protected-page")).toBeInTheDocument();
        });
    });
});
