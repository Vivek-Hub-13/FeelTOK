import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./pages/AdminDashboard";
import AppShell from "./components/AppShell";

// Auth Pages (5 screens)
import Login from "./pages/Login";
import Register from "./pages/Register";
import Invitation from "./pages/Invitation";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Authenticated Application Screens
import Dashboard from "./pages/Dashboard";
import EmotionsIndex from "./pages/EmotionsIndex";
import Timeline from "./pages/Timeline";
import Stories from "./pages/Stories";
import StoryDetail from "./pages/StoryDetail";
import EmotionsBlockPage from "./pages/EmotionsBlockPage";
import CalendarPage from "./pages/Calendar";
import Groups from "./pages/Groups";
import GroupDetail from "./pages/GroupDetail";
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import Invitations from "./pages/Invitations";
import Notifications from "./pages/Notifications";
import NotificationPreferences from "./pages/NotificationPreferences";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Authentication Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/invitation" element={<Invitation />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Authenticated Application Shell */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            {/* Hi Six is the dashboard experience. */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Feature Pages */}
            <Route path="/hi-six" element={<Navigate to="/dashboard" replace />} />
            <Route path="/emotions-index" element={<EmotionsIndex />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/stories/:id" element={<StoryDetail />} />
            <Route path="/emotions-block" element={<EmotionsBlockPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/groups/:id" element={<GroupDetail />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/invitations" element={<Invitations />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/preferences" element={<NotificationPreferences />} />
          </Route>
        </Route>

        {/* Super administrator workspace */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboard />} />
        </Route>

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
