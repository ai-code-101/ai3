import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

import HomePage from "./pages/user/HomePage";
import SearchOrganizationsPage from "./pages/user/SearchOrganizationsPage";
import ConversationsPage from "./pages/user/ConversationsPage";
import ProfilePage from "./pages/user/ProfilePage";

import OrgDashboardPage from "./pages/organization/OrgDashboardPage";
import OrgCustomerChatsPage from "./pages/organization/OrgCustomerChatsPage";
import AISettingsPage from "./pages/organization/AISettingsPage";
import AnalyticsPage from "./pages/organization/AnalyticsPage";
import OrgProfilePage from "./pages/organization/OrgProfilePage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Personal user routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute allowedRole="user">
            <HomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/search"
        element={
          <ProtectedRoute allowedRole="user">
            <SearchOrganizationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/conversations"
        element={
          <ProtectedRoute allowedRole="user">
            <ConversationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/conversations/:conversationId"
        element={
          <ProtectedRoute allowedRole="user">
            <ConversationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowedRole="user">
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Organization routes */}
      <Route
        path="/org/dashboard"
        element={
          <ProtectedRoute allowedRole="organization">
            <OrgDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/chats"
        element={
          <ProtectedRoute allowedRole="organization">
            <OrgCustomerChatsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/ai-settings"
        element={
          <ProtectedRoute allowedRole="organization">
            <AISettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/analytics"
        element={
          <ProtectedRoute allowedRole="organization">
            <AnalyticsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/org/profile"
        element={
          <ProtectedRoute allowedRole="organization">
            <OrgProfilePage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
