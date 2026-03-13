import React from "react";
import { render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import Navbar from "../components/Navbar";
import { AuthProvider } from "../contexts/AuthContext";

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

const renderWithRouter = (component, user = null) => {
  if (user) {
    localStorage.setItem("authToken", "mock-token");
    localStorage.setItem("user", JSON.stringify(user));
  } else {
    localStorage.clear();
  }

  return render(
    <BrowserRouter>
      <AuthProvider>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe("Navbar Component", () => {
  const mockOnLogout = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it("should render navbar with links", () => {
    renderWithRouter(<Navbar onLogout={mockOnLogout} />);

    expect(screen.getByText("AI-CMO")).toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Library")).toBeInTheDocument();
    expect(screen.getByText("Sources")).toBeInTheDocument();
    expect(screen.getByText("Logout")).toBeInTheDocument();
  });

  it("should call onLogout when logout button is clicked", () => {
    renderWithRouter(<Navbar onLogout={mockOnLogout} />);

    const logoutButton = screen.getByTestId("logout-button");
    logoutButton.click();

    expect(mockOnLogout).toHaveBeenCalledTimes(1);
  });

  it("should show admin link for admin users", () => {
    const adminUser = { id: "1", username: "admin", role: "admin", permissions: ["create", "read", "update", "delete", "manage_users"] };
    renderWithRouter(<Navbar onLogout={mockOnLogout} user={adminUser} />, adminUser);

    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("should not show admin link for normal users", () => {
    const normalUser = { id: "1", username: "testuser", role: "viewer", permissions: ["read"] };
    renderWithRouter(<Navbar onLogout={mockOnLogout} user={normalUser} />, normalUser);

    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("should not show admin link when user is not provided", () => {
    renderWithRouter(<Navbar onLogout={mockOnLogout} />, null);

    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });
});
