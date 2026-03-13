import { useState } from "react";
import { Link } from "react-router-dom";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import SemanticSearchWithFilters from "./SemanticSearchWithFilters";
import { usePermissions } from "../hooks/usePermissions";

export default function Navbar({ onLogout, user }) {
  const [showSearch, setShowSearch] = useState(false);
  const { isAdmin, canManageUsers, role } = usePermissions();

  return (
    <>
      <header data-testid="navbar">
        <div
          className="container"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2>AI-CMO</h2>
          <nav style={{ display: "flex", gap: "15px", alignItems: "center" }}>
            <Link to="/">Dashboard</Link>
            <Link to="/library">Library</Link>
            <Link to="/sources">Sources</Link>

            {/* Feedback - available to all users */}
            {!isAdmin() && <Link to="/feedback">Feedback</Link>}

            {/* Admin-only links */}
            {isAdmin() && <Link to="/admin">Admin</Link>}
            {isAdmin() && <Link to="/feedback-dashboard">Feedback Dashboard</Link>}
            {canManageUsers() && <Link to="/user-management">Users</Link>}

            {/* Show role badge */}
            <span style={{
              fontSize: "0.75rem",
              padding: "4px 8px",
              borderRadius: "12px",
              backgroundColor: role === "admin" ? "#dc3545" : role === "power_user" ? "#ffc107" : "#6c757d",
              color: role === "power_user" ? "#333" : "white"
            }}>
              {role?.replace("_", " ")}
            </span>

            {/* Semantic Search Button */}
            <button
              onClick={() => setShowSearch(true)}
              style={{
                background: "transparent",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
              title="Semantic Search"
            >
              <MagnifyingGlassIcon style={{ width: "18px", height: "18px" }} />
            </button>

            <button
              onClick={onLogout}
              style={{
                background: "#e74c3c",
                color: "white",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: "pointer",
              }}
              data-testid="logout-button"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      {/* Semantic Search Modal */}
      {showSearch && (
        <SemanticSearchWithFilters onClose={() => setShowSearch(false)} />
      )}
    </>
  );
}