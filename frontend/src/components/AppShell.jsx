import React from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Heart,
  BarChart3,
  Calendar,
  Users2,
  MessageSquare,
  User,
  Ticket,
  Bell,
  Settings,
  LogOut
} from "lucide-react";
import EmotionCharacter from "./EmotionCharacter";

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith("/dashboard")) return "Dashboard";
    if (path.startsWith("/hi-six")) return "Hi Six";
    if (path.startsWith("/emotions-index")) return "Emotions Index";
    if (path.startsWith("/calendar")) return "Happiness Calendar";
    if (path.startsWith("/groups")) return "Circles";
    if (path.startsWith("/messages")) return "Messages";
    if (path.startsWith("/profile")) return "My Profile";
    if (path.startsWith("/invitations")) return "Invitations";
    if (path.startsWith("/notifications")) return "Notifications";
    if (path.startsWith("/settings")) return "Settings";
    return "Home";
  };

  const workspaceNav = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/hi-six", label: "Hi Six", icon: Heart },
    { to: "/emotions-index", label: "Emotions Index", icon: BarChart3 },
    { to: "/calendar", label: "Happiness Calendar", icon: Calendar },
    { to: "/groups", label: "Circles", icon: Users2 },
    { to: "/messages", label: "Messages", icon: MessageSquare },
  ];

  const personalNav = [
    { to: "/profile", label: "My profile", icon: User },
    { to: "/invitations", label: "Invitations", icon: Ticket },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#FBF2E1] text-[#780000]">
      {/* 240px Desktop Left Sidebar */}
      <aside className="w-[240px] shrink-0 border-r border-[#780000]/15 flex flex-col justify-between p-4 bg-[#FBF2E1] select-none h-screen sticky top-0">
        <div>
          {/* Brand Wordmark */}
          <Link to="/dashboard" className="flex items-center gap-2 px-3 py-3 mb-4">
            <span className="text-xl font-bold tracking-tight text-[#780000]">
              <span className="text-[#F29AB7]">♥</span> feelTok.
            </span>
          </Link>

          {/* WORKSPACE SECTION */}
          <div className="mb-6">
            <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#780000]/60">
              Workspace
            </span>
            <nav className="mt-2 space-y-1">
              {workspaceNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-[10px] transition-colors ${
                        isActive
                          ? "bg-[#780000] text-[#FBF2E1]"
                          : "text-[#780000] hover:bg-[#F3D4AB]/60"
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* PERSONAL SECTION */}
          <div>
            <span className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#780000]/60">
              Personal
            </span>
            <nav className="mt-2 space-y-1">
              {personalNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-[10px] transition-colors ${
                        isActive
                          ? "bg-[#780000] text-[#FBF2E1]"
                          : "text-[#780000] hover:bg-[#F3D4AB]/60"
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Sidebar: Invite Callout + User Footer */}
        <div className="space-y-3 pt-4 border-t border-[#780000]/15">
          {/* Cream Invite Card with Love & Thank you characters */}
          <div className="p-3 bg-[#F3D4AB] rounded-[14px] border border-[#780000]/15 relative overflow-hidden">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-[#780000]">Better together.</span>
              <div className="flex -space-x-2">
                <EmotionCharacter id="love" size={28} />
                <EmotionCharacter id="thank-you" size={28} />
              </div>
            </div>
            <p className="text-[10px] text-[#780000]/80 leading-tight mb-2">
              Share feelings and cultivate your circle.
            </p>
            <Link
              to="/invitations"
              className="block w-full py-1 text-center bg-[#780000] text-[#FBF2E1] hover:bg-[#5f0000] text-[11px] font-bold rounded-[8px] transition-colors"
            >
              Invite a friend
            </Link>
          </div>

          {/* User Row */}
          <div className="flex items-center justify-between px-2 pt-1">
            <Link to="/profile" className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {user?.displayName?.[0] || "U"}
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-[#780000] truncate">
                  {user?.displayName || "My Account"}
                </p>
                <p className="text-[10px] text-[#780000]/70 truncate">
                  {user?.email || ""}
                </p>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              className="text-[#780000] opacity-60 hover:opacity-100 p-1 rounded hover:bg-[#F0D5B2]"
              title="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area: Header (72px) + Content (~1200px max) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[72px] border-b border-[#780000]/15 px-8 flex items-center justify-between bg-[#FBF2E1] shrink-0 sticky top-0 z-20">
          <div className="text-xs font-semibold text-[#780000]/70 flex items-center gap-1.5">
            <span>FeelTok</span>
            <span>/</span>
            <span className="text-[#780000] font-bold">{getPageTitle()}</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/notifications"
              className="relative p-2 text-[#780000] hover:bg-[#F3D4AB]/60 rounded-full transition-colors"
              title="Notifications"
            >
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#780000]"></span>
            </Link>

            <Link to="/profile" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs uppercase border border-[#FBF2E1]">
                {user?.displayName?.[0] || "U"}
              </div>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-8 max-w-[1240px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
