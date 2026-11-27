import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppShell from "./components/AppShell";

// Auth Pages (5 screens)
import Login from "./pages/Login";
import Invitation from "./pages/Invitation";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Authenticated Application Screens
import Dashboard from "./pages/Dashboard";
import HiSix from "./pages/HiSix";
import EmotionsIndex from "./pages/EmotionsIndex";
import CalendarPage from "./pages/Calendar";
import Groups from "./pages/Groups";
import GroupDetail from "./pages/GroupDetail";
import Messages from "./pages/Messages";
import Profile from "./pages/Profile";
import Invitations from "./pages/Invitations";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";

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
            {/* Existing Dashboard explicitly preserved */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Feature Pages */}
            <Route path="/hi-six" element={<HiSix />} />
            <Route path="/emotions-index" element={<EmotionsIndex />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/groups" element={<Groups />} />
            <Route path="/groups/:id" element={<GroupDetail />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/invitations" element={<Invitations />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}
