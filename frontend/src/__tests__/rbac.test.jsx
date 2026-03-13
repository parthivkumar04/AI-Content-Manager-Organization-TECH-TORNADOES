import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";
import { AuthProvider, ROLES, PERMISSIONS } from "../contexts/AuthContext";
import PermissionGate, { AdminOnly, PowerUserOnly, Can } from "../components/PermissionGate";
import { usePermissions } from "../hooks/usePermissions";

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

// Mock users for testing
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

// Helper component to test hooks
const TestComponent = ({ children }) => {
    const permissions = usePermissions();
    return <div data-testid="test-component">{children(permissions)}</div>;
};

// Helper to render with AuthProvider
const renderWithAuth = (component, user = null) => {
    if (user) {
        localStorage.setItem("authToken", "mock-token");
        localStorage.setItem("user", JSON.stringify(user));
    } else {
        localStorage.clear();
    }

    return render(
        <BrowserRouter>
            <AuthProvider>{component}</AuthProvider>
        </BrowserRouter>
    );
};

describe("RBAC - Role-Based Access Control", () => {
    beforeEach(() => {
        localStorage.clear();
        jest.clearAllMocks();
    });

    afterEach(() => {
        localStorage.clear();
    });

    describe("AuthContext - User Roles", () => {
        it("should identify admin role correctly", () => {
            renderWithAuth(
                <TestComponent>
                    {({ isAdmin, role }) => (
                        <div>
                            <span data-testid="is-admin">{isAdmin().toString()}</span>
                            <span data-testid="role">{role}</span>
                        </div>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("is-admin")).toHaveTextContent("true");
            expect(screen.getByTestId("role")).toHaveTextContent(ROLES.ADMIN);
        });

        it("should identify power user role correctly", () => {
            renderWithAuth(
                <TestComponent>
                    {({ isPowerUser, role }) => (
                        <div>
                            <span data-testid="is-power-user">{isPowerUser().toString()}</span>
                            <span data-testid="role">{role}</span>
                        </div>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("is-power-user")).toHaveTextContent("true");
            expect(screen.getByTestId("role")).toHaveTextContent(ROLES.POWER_USER);
        });

        it("should identify viewer role correctly", () => {
            renderWithAuth(
                <TestComponent>
                    {({ isViewer, role }) => (
                        <div>
                            <span data-testid="is-viewer">{isViewer().toString()}</span>
                            <span data-testid="role">{role}</span>
                        </div>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("is-viewer")).toHaveTextContent("true");
            expect(screen.getByTestId("role")).toHaveTextContent(ROLES.VIEWER);
        });
    });

    describe("Permission Checks - canCreate()", () => {
        it("should return true for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canCreate }) => (
                        <span data-testid="can-create">{canCreate().toString()}</span>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("can-create")).toHaveTextContent("true");
        });

        it("should return true for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canCreate }) => (
                        <span data-testid="can-create">{canCreate().toString()}</span>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("can-create")).toHaveTextContent("true");
        });

        it("should return false for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canCreate }) => (
                        <span data-testid="can-create">{canCreate().toString()}</span>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("can-create")).toHaveTextContent("false");
        });
    });

    describe("Permission Checks - canUpdate()", () => {
        it("should return true for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canUpdate }) => (
                        <span data-testid="can-update">{canUpdate().toString()}</span>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("can-update")).toHaveTextContent("true");
        });

        it("should return true for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canUpdate }) => (
                        <span data-testid="can-update">{canUpdate().toString()}</span>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("can-update")).toHaveTextContent("true");
        });

        it("should return false for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canUpdate }) => (
                        <span data-testid="can-update">{canUpdate().toString()}</span>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("can-update")).toHaveTextContent("false");
        });
    });

    describe("Permission Checks - canDelete()", () => {
        it("should return true only for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canDelete }) => (
                        <span data-testid="can-delete">{canDelete().toString()}</span>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("can-delete")).toHaveTextContent("true");
        });

        it("should return false for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canDelete }) => (
                        <span data-testid="can-delete">{canDelete().toString()}</span>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("can-delete")).toHaveTextContent("false");
        });

        it("should return false for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canDelete }) => (
                        <span data-testid="can-delete">{canDelete().toString()}</span>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("can-delete")).toHaveTextContent("false");
        });
    });

    describe("Permission Checks - canRead()", () => {
        it("should return true for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canRead }) => (
                        <span data-testid="can-read">{canRead().toString()}</span>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("can-read")).toHaveTextContent("true");
        });

        it("should return true for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canRead }) => (
                        <span data-testid="can-read">{canRead().toString()}</span>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("can-read")).toHaveTextContent("true");
        });

        it("should return true for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canRead }) => (
                        <span data-testid="can-read">{canRead().toString()}</span>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("can-read")).toHaveTextContent("true");
        });
    });

    describe("Permission Checks - canManageUsers()", () => {
        it("should return true only for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canManageUsers }) => (
                        <span data-testid="can-manage-users">{canManageUsers().toString()}</span>
                    )}
                </TestComponent>,
                mockAdmin
            );

            expect(screen.getByTestId("can-manage-users")).toHaveTextContent("true");
        });

        it("should return false for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canManageUsers }) => (
                        <span data-testid="can-manage-users">{canManageUsers().toString()}</span>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            expect(screen.getByTestId("can-manage-users")).toHaveTextContent("false");
        });

        it("should return false for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ canManageUsers }) => (
                        <span data-testid="can-manage-users">{canManageUsers().toString()}</span>
                    )}
                </TestComponent>,
                mockViewer
            );

            expect(screen.getByTestId("can-manage-users")).toHaveTextContent("false");
        });
    });

    describe("Role-Based UI Rendering - Action Buttons", () => {
        const ActionButtons = () => {
            const { canCreate, canUpdate, canDelete } = usePermissions();

            return (
                <div>
                    {canCreate() && <button data-testid="create-btn">Create</button>}
                    {canUpdate() && <button data-testid="update-btn">Update</button>}
                    {canDelete() && <button data-testid="delete-btn">Delete</button>}
                    <button data-testid="view-btn">View</button>
                </div>
            );
        };

        it("Admin should see all action buttons (Create, Update, Delete, View)", () => {
            renderWithAuth(<ActionButtons />, mockAdmin);

            expect(screen.getByTestId("create-btn")).toBeInTheDocument();
            expect(screen.getByTestId("update-btn")).toBeInTheDocument();
            expect(screen.getByTestId("delete-btn")).toBeInTheDocument();
            expect(screen.getByTestId("view-btn")).toBeInTheDocument();
        });

        it("Power User should see Create, Update, View but NOT Delete button", () => {
            renderWithAuth(<ActionButtons />, mockPowerUser);

            expect(screen.getByTestId("create-btn")).toBeInTheDocument();
            expect(screen.getByTestId("update-btn")).toBeInTheDocument();
            expect(screen.queryByTestId("delete-btn")).not.toBeInTheDocument();
            expect(screen.getByTestId("view-btn")).toBeInTheDocument();
        });

        it("Viewer should only see View button", () => {
            renderWithAuth(<ActionButtons />, mockViewer);

            expect(screen.queryByTestId("create-btn")).not.toBeInTheDocument();
            expect(screen.queryByTestId("update-btn")).not.toBeInTheDocument();
            expect(screen.queryByTestId("delete-btn")).not.toBeInTheDocument();
            expect(screen.getByTestId("view-btn")).toBeInTheDocument();
        });

        it("unauthorized buttons should be completely hidden, not just disabled", () => {
            renderWithAuth(<ActionButtons />, mockViewer);

            // Verify buttons are not in DOM at all
            const createBtn = screen.queryByTestId("create-btn");
            const updateBtn = screen.queryByTestId("update-btn");
            const deleteBtn = screen.queryByTestId("delete-btn");

            expect(createBtn).toBeNull();
            expect(updateBtn).toBeNull();
            expect(deleteBtn).toBeNull();
        });
    });

    describe("PermissionGate Component", () => {
        it("should render children when user has required permission", () => {
            renderWithAuth(
                <PermissionGate permissions={[PERMISSIONS.CREATE]}>
                    <div data-testid="protected-content">Protected Content</div>
                </PermissionGate>,
                mockAdmin
            );

            expect(screen.getByTestId("protected-content")).toBeInTheDocument();
        });

        it("should not render children when user lacks permission", () => {
            renderWithAuth(
                <PermissionGate permissions={[PERMISSIONS.CREATE]}>
                    <div data-testid="protected-content">Protected Content</div>
                </PermissionGate>,
                mockViewer
            );

            expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
        });

        it("should render fallback when user lacks permission", () => {
            renderWithAuth(
                <PermissionGate
                    permissions={[PERMISSIONS.DELETE]}
                    fallback={<div data-testid="fallback">No Permission</div>}
                >
                    <div data-testid="protected-content">Protected Content</div>
                </PermissionGate>,
                mockPowerUser
            );

            expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
            expect(screen.getByTestId("fallback")).toBeInTheDocument();
        });
    });

    describe("AdminOnly Component", () => {
        it("should render content for Admin", () => {
            renderWithAuth(
                <AdminOnly>
                    <div data-testid="admin-content">Admin Only Content</div>
                </AdminOnly>,
                mockAdmin
            );

            expect(screen.getByTestId("admin-content")).toBeInTheDocument();
        });

        it("should not render content for Power User", () => {
            renderWithAuth(
                <AdminOnly>
                    <div data-testid="admin-content">Admin Only Content</div>
                </AdminOnly>,
                mockPowerUser
            );

            expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
        });

        it("should not render content for Viewer", () => {
            renderWithAuth(
                <AdminOnly>
                    <div data-testid="admin-content">Admin Only Content</div>
                </AdminOnly>,
                mockViewer
            );

            expect(screen.queryByTestId("admin-content")).not.toBeInTheDocument();
        });
    });

    describe("PowerUserOnly Component", () => {
        it("should render content for Admin", () => {
            renderWithAuth(
                <PowerUserOnly>
                    <div data-testid="power-user-content">Power User Content</div>
                </PowerUserOnly>,
                mockAdmin
            );

            expect(screen.getByTestId("power-user-content")).toBeInTheDocument();
        });

        it("should render content for Power User", () => {
            renderWithAuth(
                <PowerUserOnly>
                    <div data-testid="power-user-content">Power User Content</div>
                </PowerUserOnly>,
                mockPowerUser
            );

            expect(screen.getByTestId("power-user-content")).toBeInTheDocument();
        });

        it("should not render content for Viewer", () => {
            renderWithAuth(
                <PowerUserOnly>
                    <div data-testid="power-user-content">Power User Content</div>
                </PowerUserOnly>,
                mockViewer
            );

            expect(screen.queryByTestId("power-user-content")).not.toBeInTheDocument();
        });
    });

    describe("Can Component", () => {
        it("should render when user has the specified permission", () => {
            renderWithAuth(
                <Can do={PERMISSIONS.DELETE}>
                    <button data-testid="delete-button">Delete</button>
                </Can>,
                mockAdmin
            );

            expect(screen.getByTestId("delete-button")).toBeInTheDocument();
        });

        it("should not render when user lacks the specified permission", () => {
            renderWithAuth(
                <Can do={PERMISSIONS.DELETE}>
                    <button data-testid="delete-button">Delete</button>
                </Can>,
                mockPowerUser
            );

            expect(screen.queryByTestId("delete-button")).not.toBeInTheDocument();
        });
    });

    describe("Role-Based Navigation", () => {
        const Navigation = () => {
            const { isAdmin, canManageUsers } = usePermissions();

            return (
                <nav>
                    <a href="/" data-testid="nav-home">Home</a>
                    <a href="/library" data-testid="nav-library">Library</a>
                    {isAdmin() && <a href="/admin" data-testid="nav-admin">Admin</a>}
                    {canManageUsers() && <a href="/users" data-testid="nav-users">Users</a>}
                </nav>
            );
        };

        it("Admin should see all navigation items including admin links", () => {
            renderWithAuth(<Navigation />, mockAdmin);

            expect(screen.getByTestId("nav-home")).toBeInTheDocument();
            expect(screen.getByTestId("nav-library")).toBeInTheDocument();
            expect(screen.getByTestId("nav-admin")).toBeInTheDocument();
            expect(screen.getByTestId("nav-users")).toBeInTheDocument();
        });

        it("Power User should not see admin navigation items", () => {
            renderWithAuth(<Navigation />, mockPowerUser);

            expect(screen.getByTestId("nav-home")).toBeInTheDocument();
            expect(screen.getByTestId("nav-library")).toBeInTheDocument();
            expect(screen.queryByTestId("nav-admin")).not.toBeInTheDocument();
            expect(screen.queryByTestId("nav-users")).not.toBeInTheDocument();
        });

        it("Viewer should not see admin navigation items", () => {
            renderWithAuth(<Navigation />, mockViewer);

            expect(screen.getByTestId("nav-home")).toBeInTheDocument();
            expect(screen.getByTestId("nav-library")).toBeInTheDocument();
            expect(screen.queryByTestId("nav-admin")).not.toBeInTheDocument();
            expect(screen.queryByTestId("nav-users")).not.toBeInTheDocument();
        });
    });

    describe("Component Conditional Rendering", () => {
        const FeatureComponent = () => {
            const { canCreate, canDelete } = usePermissions();

            return (
                <div>
                    {canCreate() ? (
                        <div data-testid="create-feature">Create Feature Available</div>
                    ) : (
                        <div data-testid="create-disabled">Create Feature Disabled</div>
                    )}
                    {canDelete() ? (
                        <div data-testid="delete-feature">Delete Feature Available</div>
                    ) : (
                        <div data-testid="delete-disabled">Delete Feature Disabled</div>
                    )}
                </div>
            );
        };

        it("should show appropriate messages for Admin", () => {
            renderWithAuth(<FeatureComponent />, mockAdmin);

            expect(screen.getByTestId("create-feature")).toBeInTheDocument();
            expect(screen.getByTestId("delete-feature")).toBeInTheDocument();
            expect(screen.queryByTestId("create-disabled")).not.toBeInTheDocument();
            expect(screen.queryByTestId("delete-disabled")).not.toBeInTheDocument();
        });

        it("should show appropriate messages for Power User", () => {
            renderWithAuth(<FeatureComponent />, mockPowerUser);

            expect(screen.getByTestId("create-feature")).toBeInTheDocument();
            expect(screen.getByTestId("delete-disabled")).toBeInTheDocument();
            expect(screen.queryByTestId("create-disabled")).not.toBeInTheDocument();
            expect(screen.queryByTestId("delete-feature")).not.toBeInTheDocument();
        });

        it("should show appropriate messages for Viewer", () => {
            renderWithAuth(<FeatureComponent />, mockViewer);

            expect(screen.getByTestId("create-disabled")).toBeInTheDocument();
            expect(screen.getByTestId("delete-disabled")).toBeInTheDocument();
            expect(screen.queryByTestId("create-feature")).not.toBeInTheDocument();
            expect(screen.queryByTestId("delete-feature")).not.toBeInTheDocument();
        });
    });

    describe("Authentication State Management", () => {
        it("should load user from localStorage on mount", async () => {
            // Set up localStorage before rendering
            localStorage.clear();
            localStorage.setItem("authToken", "mock-token");
            localStorage.setItem("user", JSON.stringify(mockAdmin));

            // Render without passing user to renderWithAuth to test localStorage loading
            render(
                <BrowserRouter>
                    <AuthProvider>
                        <TestComponent>
                            {({ user }) => (
                                <div data-testid="username">{user?.username || "none"}</div>
                            )}
                        </TestComponent>
                    </AuthProvider>
                </BrowserRouter>
            );

            // Wait for AuthContext to load user from localStorage
            await waitFor(() => {
                const element = screen.getByTestId("username");
                expect(element.textContent).toBe("admin");
            }, { timeout: 3000 });
        });

        it("should clear user on logout", async () => {
            const { useAuth } = require("../contexts/AuthContext");

            const LogoutTest = () => {
                const { user, logout } = useAuth();

                return (
                    <div>
                        <div data-testid="username">{user?.username || "none"}</div>
                        <button onClick={logout} data-testid="logout-btn">Logout</button>
                    </div>
                );
            };

            renderWithAuth(<LogoutTest />, mockAdmin);

            await waitFor(() => {
                expect(screen.getByTestId("username")).toHaveTextContent("admin");
            });

            const logoutBtn = screen.getByTestId("logout-btn");
            logoutBtn.click();

            await waitFor(() => {
                expect(screen.getByTestId("username")).toHaveTextContent("none");
            });
        });
    });

    describe("Permission Arrays", () => {
        it("should return correct permissions array for Admin", () => {
            renderWithAuth(
                <TestComponent>
                    {({ permissions }) => (
                        <div data-testid="permissions">{permissions.join(",")}</div>
                    )}
                </TestComponent>,
                mockAdmin
            );

            const permissionsText = screen.getByTestId("permissions").textContent;
            expect(permissionsText).toContain("create");
            expect(permissionsText).toContain("read");
            expect(permissionsText).toContain("update");
            expect(permissionsText).toContain("delete");
            expect(permissionsText).toContain("manage_users");
        });

        it("should return correct permissions array for Power User", () => {
            renderWithAuth(
                <TestComponent>
                    {({ permissions }) => (
                        <div data-testid="permissions">{permissions.join(",")}</div>
                    )}
                </TestComponent>,
                mockPowerUser
            );

            const permissionsText = screen.getByTestId("permissions").textContent;
            expect(permissionsText).toContain("create");
            expect(permissionsText).toContain("read");
            expect(permissionsText).toContain("update");
            expect(permissionsText).not.toContain("delete");
        });

        it("should return correct permissions array for Viewer", () => {
            renderWithAuth(
                <TestComponent>
                    {({ permissions }) => (
                        <div data-testid="permissions">{permissions.join(",")}</div>
                    )}
                </TestComponent>,
                mockViewer
            );

            const permissionsText = screen.getByTestId("permissions").textContent;
            expect(permissionsText).toBe("read");
        });
    });
});
