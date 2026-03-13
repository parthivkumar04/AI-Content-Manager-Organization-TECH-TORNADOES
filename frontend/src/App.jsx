import React, { useState } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import AppRoutes from "./routes/AppRoutes";
import Login from "./pages/auth/Login";
import PopupMessage from "./components/PopupMessage";
import { logAudit } from "./utils/audit";
import { AuthProvider, useAuth } from "./contexts/AuthContext";

function AppContent() {
  const { isAuthenticated, user, login, logout } = useAuth();
  const [popupMessage, setPopupMessage] = useState("");

  // Login handler
  const handleLogin = async (username, password) => {
    try {
      const res = await fetch("http://localhost:5050/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPopupMessage(data.message || "❌ Invalid credentials. Please try again.");
        return;
      }

      login(data.user, data.token);
      setPopupMessage(`👋 Welcome back, ${data.user.username}!`);
      logAudit("login", { username: data.user.username });
    } catch {
      setPopupMessage("⚠️ Login failed. Please check your connection.");
    }
  };

  // Signup handler
  const handleSignup = async (username, password) => {
    try {
      const res = await fetch("http://localhost:5050/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPopupMessage(data.message || "❌ Signup failed. Please try again.");
        return;
      }

      setPopupMessage("✅ Account created successfully! You can now log in.");
    } catch {
      setPopupMessage("⚠️ Signup failed. Please check your connection.");
    }
  };

  // Logout handler
  const handleLogout = async () => {
    const username = user?.username || "User";

    // Call backend logout endpoint to log the activity
    try {
      const token = localStorage.getItem('authToken');
      const res = await fetch("http://localhost:5050/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
    } catch (error) {
      console.error('[App] Error calling logout endpoint:', error);
      // Continue with logout even if backend call fails
    }

    // Clear local state
    logout();
    setPopupMessage(`👋 Logged out. Your sources remain available for next login, ${username}.`);
    logAudit("logout", { username });
  };

  return (
    <div>
      {isAuthenticated ? (
        <>
          <Navbar onLogout={handleLogout} user={user} />
          <main className="container">
            <AppRoutes user={user} />
          </main>
          <Footer />
        </>
      ) : (
        <Login onLogin={handleLogin} onSignup={handleSignup} />
      )}
      <PopupMessage
        message={popupMessage}
        onClose={() => setPopupMessage("")}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}