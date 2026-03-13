import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "../pages/Dashboard";
import Library from "../pages/Library";
import DocumentViewer from "../pages/DocumentViewer";
import Sources from "../pages/Sources";
import LocalViewer from "../pages/LocalViewer";
import CloudViewer from "../pages/CloudViewer";
import AdminConsole from "../pages/AdminConsole";
import DuplicateTest from "../pages/DuplicateTest";
import FeedbackForm from "../pages/FeedbackForm";
import FeedbackDashboard from "../pages/FeedbackDashboard";
import UserManagement from "../pages/UserManagement";
import ProtectedRoute from "../components/ProtectedRoute";
import { PERMISSIONS, ROLES } from "../contexts/AuthContext";

export default function AppRoutes({ user }) {
  return (
    <Routes>
      {/* Public routes (all authenticated users) */}
      <Route path="/" element={<Dashboard user={user} />} />
      <Route path="/library" element={<Library />} />
      <Route path="/document/:id" element={<DocumentViewer />} />
      <Route path="/sources" element={<Sources />} />
      <Route path="/local/:id" element={<LocalViewer />} />
      <Route path="/cloud/:id" element={<CloudViewer />} />
      <Route path="/duplicate-test" element={<DuplicateTest />} />
      <Route path="/feedback" element={<FeedbackForm />} />

      {/* Admin-only routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole={ROLES.ADMIN}>
            <AdminConsole />
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback-dashboard"
        element={
          <ProtectedRoute requiredRole={ROLES.ADMIN}>
            <FeedbackDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user-management"
        element={
          <ProtectedRoute requiredPermissions={[PERMISSIONS.MANAGE_USERS]}>
            <UserManagement />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
