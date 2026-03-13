import React from "react";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { describe, it, expect, beforeEach } from "@jest/globals";
import { AuthProvider, ROLES } from "../contexts/AuthContext";
import UserManagement from "../pages/UserManagement";
import * as usersApi from "../api/users";

// Mock the users API
jest.mock("../api/users");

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

// Mock window.confirm
global.confirm = jest.fn();

// Mock admin user
const mockAdmin = {
    id: "1",
    username: "admin",
    role: ROLES.ADMIN,
    permissions: ["create", "read", "update", "delete", "manage_users", "manage_settings"]
};

// Mock users data
const mockUsers = [
    {
        _id: "1",
        username: "admin",
        role: ROLES.ADMIN,
        createdAt: "2024-01-01T00:00:00.000Z"
    },
    {
        _id: "2",
        username: "poweruser",
        role: ROLES.POWER_USER,
        createdAt: "2024-01-15T00:00:00.000Z"
    },
    {
        _id: "3",
        username: "viewer",
        role: ROLES.VIEWER,
        createdAt: "2024-02-01T00:00:00.000Z"
    }
];

// Helper to render with router and auth
const renderWithAuth = (component, user = mockAdmin) => {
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

// Helper to find a table row by username (avoids multiple element issues)
const findRowByUsername = (username) => {
    const rows = screen.getAllByRole("row");
    return rows.find(row => {
        const cells = row.querySelectorAll("td");
        return cells.length > 0 && cells[0].textContent.includes(username);
    });
};

// Note: act() warnings are suppressed globally in setupTests.js

describe("UserManagement Component", () => {
    beforeEach(() => {
        localStorage.clear();
        jest.clearAllMocks();
        global.confirm.mockReturnValue(true);
        usersApi.getAllUsers.mockResolvedValue(mockUsers);
    });

    describe("Component Rendering", () => {
        it("should render user management page", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("User Management")).toBeInTheDocument();
            });
        });

        it("should display loading state initially", () => {
            renderWithAuth(<UserManagement />);

            expect(screen.getByText(/Loading users/i)).toBeInTheDocument();
        });

        it("should display users table after loading", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("User Management")).toBeInTheDocument();
            });

            await waitFor(() => {
                // Use getAllByText since usernames also appear in role badges
                const adminElements = screen.getAllByText("admin");
                expect(adminElements.length).toBeGreaterThan(0);

                const poweruserElements = screen.getAllByText("poweruser");
                expect(poweruserElements.length).toBeGreaterThan(0);

                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });
        });

        it("should display role permissions information", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("Role Permissions")).toBeInTheDocument();
                // These role names might appear multiple times (in table and role cards)
                const adminElements = screen.getAllByText("Admin");
                expect(adminElements.length).toBeGreaterThan(0);

                const powerUserElements = screen.getAllByText("Power User");
                expect(powerUserElements.length).toBeGreaterThan(0);

                const viewerElements = screen.getAllByText("Viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });
        });
    });

    describe("User List Display", () => {
        it("should display all users in table", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                // Use getAllByText since usernames also appear in role badges
                mockUsers.forEach(user => {
                    const elements = screen.getAllByText(user.username);
                    expect(elements.length).toBeGreaterThan(0);
                });
            });
        });

        it("should display user roles with correct badges", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const adminBadges = screen.getAllByText(/admin/i);
                const powerUserBadges = screen.getAllByText(/power user/i);
                const viewerBadges = screen.getAllByText(/viewer/i);

                expect(adminBadges.length).toBeGreaterThan(0);
                expect(powerUserBadges.length).toBeGreaterThan(0);
                expect(viewerBadges.length).toBeGreaterThan(0);
            });
        });

        it("should mark current user with (You) badge", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("(You)")).toBeInTheDocument();
            });
        });

        it("should display created dates", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                // Check that dates are displayed (format may vary)
                const dateElements = screen.getAllByText(/\d{1,2}\/\d{1,2}\/\d{4}/);
                expect(dateElements.length).toBeGreaterThan(0);
            });
        });
    });

    describe("Role Change Functionality", () => {
        it("should display role dropdown for other users", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const selects = screen.getAllByRole("combobox");
                // Should have dropdowns for non-current users
                expect(selects.length).toBeGreaterThan(0);
            });
        });

        it("should not display role dropdown for current user", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                // Find admin row by checking first cell content
                const rows = screen.getAllByRole("row");
                const adminRow = rows.find(row => {
                    const cells = row.querySelectorAll("td");
                    return cells.length > 0 && cells[0].textContent.includes("admin");
                });

                const selects = adminRow.querySelectorAll("select");
                expect(selects.length).toBe(0);
            });
        });

        it("should call updateUserRole when role is changed", async () => {
            usersApi.updateUserRole.mockResolvedValue({
                message: "User role updated successfully",
                user: { ...mockUsers[2], role: ROLES.POWER_USER }
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            // Find the viewer's role dropdown
            const viewerRow = findRowByUsername("viewer");
            const roleSelect = viewerRow.querySelector("select");

            fireEvent.change(roleSelect, { target: { value: ROLES.POWER_USER } });

            await waitFor(() => {
                expect(usersApi.updateUserRole).toHaveBeenCalledWith("3", ROLES.POWER_USER);
            });
        });

        it("should display success message after role change", async () => {
            usersApi.updateUserRole.mockResolvedValue({
                message: "User role updated successfully"
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            const viewerRow = findRowByUsername("viewer");
            const roleSelect = viewerRow.querySelector("select");

            fireEvent.change(roleSelect, { target: { value: ROLES.POWER_USER } });

            await waitFor(() => {
                expect(screen.getByText(/User role updated successfully/i)).toBeInTheDocument();
            });
        });

        it("should display error message if role change fails", async () => {
            usersApi.updateUserRole.mockRejectedValue(new Error("Failed to update role"));

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            // Find the viewer username in the table (not in the role badge)
            const rows = screen.getAllByRole("row");
            const viewerRow = rows.find(row => {
                const cells = row.querySelectorAll("td");
                return cells.length > 0 && cells[0].textContent.includes("viewer");
            });

            const roleSelect = viewerRow.querySelector("select");

            fireEvent.change(roleSelect, { target: { value: ROLES.POWER_USER } });

            await waitFor(() => {
                expect(screen.getByText(/Failed to update role/i)).toBeInTheDocument();
            });
        });
    });

    describe("User Deletion", () => {
        it("should display delete button for other users", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const deleteButtons = screen.getAllByText("Delete");
                // Should have delete buttons for non-current users
                expect(deleteButtons.length).toBeGreaterThan(0);
            });
        });

        it("should not display delete button for current user", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const adminElements = screen.getAllByText("admin");
                expect(adminElements.length).toBeGreaterThan(0);
            });

            const adminRow = findRowByUsername("admin");
            const deleteButtons = adminRow.querySelectorAll("button");
            const hasDeleteButton = Array.from(deleteButtons).some(
                btn => btn.textContent === "Delete"
            );
            expect(hasDeleteButton).toBe(false);
        });

        it("should show confirmation dialog before deleting", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            const viewerRow = findRowByUsername("viewer");
            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            expect(global.confirm).toHaveBeenCalledWith(
                "Are you sure you want to delete this user?"
            );
        });

        it("should call deleteUser when confirmed", async () => {
            usersApi.deleteUser.mockResolvedValue({
                message: "User deleted successfully"
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            const viewerRow = findRowByUsername("viewer");
            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            await waitFor(() => {
                expect(usersApi.deleteUser).toHaveBeenCalledWith("3");
            });
        });

        it("should not delete if user cancels confirmation", async () => {
            global.confirm.mockReturnValue(false);

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            const viewerRow = findRowByUsername("viewer");
            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            expect(usersApi.deleteUser).not.toHaveBeenCalled();
        });

        it("should display success message after deletion", async () => {
            usersApi.deleteUser.mockResolvedValue({
                message: "User deleted successfully"
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            const viewerRow = findRowByUsername("viewer");
            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            await waitFor(() => {
                expect(screen.getByText(/User deleted successfully/i)).toBeInTheDocument();
            });
        });

        it("should display error message if deletion fails", async () => {
            usersApi.deleteUser.mockRejectedValue(new Error("Failed to delete user"));

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            // Find the viewer username in the table (not in the role badge)
            const rows = screen.getAllByRole("row");
            const viewerRow = rows.find(row => {
                const cells = row.querySelectorAll("td");
                return cells.length > 0 && cells[0].textContent.includes("viewer");
            });

            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            await waitFor(() => {
                expect(screen.getByText(/Failed to delete user/i)).toBeInTheDocument();
            });
        });
    });

    describe("Error Handling", () => {
        it("should display error message if fetching users fails", async () => {
            usersApi.getAllUsers.mockRejectedValue(new Error("Failed to fetch users"));

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText(/Failed to fetch users/i)).toBeInTheDocument();
            });
        });

        it("should not crash if users array is empty", async () => {
            usersApi.getAllUsers.mockResolvedValue([]);

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("User Management")).toBeInTheDocument();
            });

            // Should still render the table structure
            expect(screen.getByText("Username")).toBeInTheDocument();
            expect(screen.getByText("Role")).toBeInTheDocument();
        });
    });

    describe("Role Permission Cards", () => {
        it("should display admin permissions", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("Full system access")).toBeInTheDocument();
                expect(screen.getByText("Manage users")).toBeInTheDocument();
                expect(screen.getByText("Manage settings")).toBeInTheDocument();
            });
        });

        it("should display power user permissions", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("Create content")).toBeInTheDocument();
                expect(screen.getByText("Update content")).toBeInTheDocument();
                expect(screen.getByText("Cannot delete")).toBeInTheDocument();
            });
        });

        it("should display viewer permissions", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(screen.getByText("Read-only access")).toBeInTheDocument();
                expect(screen.getByText("View all content")).toBeInTheDocument();
                expect(screen.getByText("Cannot modify")).toBeInTheDocument();
            });
        });
    });

    describe("API Integration", () => {
        it("should call getAllUsers on component mount", async () => {
            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                expect(usersApi.getAllUsers).toHaveBeenCalledTimes(1);
            });
        });

        it("should refresh user list after role change", async () => {
            usersApi.updateUserRole.mockResolvedValue({
                message: "User role updated successfully"
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            // Clear the mock to count new calls
            usersApi.getAllUsers.mockClear();

            const viewerRow = findRowByUsername("viewer");
            const roleSelect = viewerRow.querySelector("select");

            fireEvent.change(roleSelect, { target: { value: ROLES.POWER_USER } });

            await waitFor(() => {
                // Should call getAllUsers again to refresh the list
                expect(usersApi.getAllUsers).toHaveBeenCalled();
            });
        });

        it("should refresh user list after deletion", async () => {
            usersApi.deleteUser.mockResolvedValue({
                message: "User deleted successfully"
            });

            renderWithAuth(<UserManagement />);

            await waitFor(() => {
                const viewerElements = screen.getAllByText("viewer");
                expect(viewerElements.length).toBeGreaterThan(0);
            });

            // Clear the mock to count new calls
            usersApi.getAllUsers.mockClear();

            const viewerRow = findRowByUsername("viewer");
            const deleteButton = Array.from(viewerRow.querySelectorAll("button")).find(
                btn => btn.textContent === "Delete"
            );

            fireEvent.click(deleteButton);

            await waitFor(() => {
                // Should call getAllUsers again to refresh the list
                expect(usersApi.getAllUsers).toHaveBeenCalled();
            });
        });
    });
});
