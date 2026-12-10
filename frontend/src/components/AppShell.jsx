import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import NotificationProvider from "../context/NotificationProvider";
import { useNotifications } from "../context/notificationContext";
import {
  LayoutDashboard,
  BarChart3,
  Clock,
  BookOpen,
  Sparkles,
  Calendar,
  Users2,
  MessageSquare,
  User,
  Ticket,
  Bell,
  ShieldCheck,
  LogOut,
  X
} from "lucide-react";
import { notificationTargetPath } from "../utils/notificationUtils";

export default function AppShell() {
  return <NotificationProvider><Shell /></NotificationProvider>;
}

function Shell() {
  const { user, logout } = useAuth();
  const { unreadCount, toasts, dismissToast, markRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const openToast = async toast => {
    dismissToast(toast._id);
    try {
      if (!toast.isRead) await markRead([toast._id]);
    } catch { /* Navigation still proceeds; feed stays authoritative. */ }
    navigate(notificationTargetPath(toast));
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      window.alert(error.message || "Could not log out. Please try again.");
    }
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith("/dashboard")) return "Dashboard";
    if (path.startsWith("/emotions-index")) return "Emotions Index";
    if (path.startsWith("/timeline")) return "Timeline";
    if (path.startsWith("/stories/")) return "Story Reader";
    if (path.startsWith("/stories")) return "Curated Stories";
    if (path.startsWith("/emotions-block")) return "Emotions Block";
    if (path.startsWith("/calendar")) return "Happiness Calendar";
    if (path.startsWith("/groups")) return "Circles";
    if (path.startsWith("/messages")) return "Messages";
    if (path.startsWith("/profile")) return "My Profile";
    if (path.startsWith("/invitations")) return "Invitations";
    if (path.startsWith("/notifications/preferences")) return "Notification Preferences";
    if (path.startsWith("/notifications")) return "Notifications";
    return "Home";
  };

  const workspaceNav = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/timeline", label: "Timeline", icon: Clock },
    { to: "/stories", label: "Curated Stories", icon: BookOpen },
    { to: "/emotions-block", label: "Emotions Block", icon: Sparkles },
    { to: "/emotions-index", label: "Emotions Index", icon: BarChart3 },
    { to: "/calendar", label: "Happiness Calendar", icon: Calendar },
    { to: "/groups", label: "Circles", icon: Users2 },
    { to: "/messages", label: "Messages", icon: MessageSquare },
  ];

  const personalNav = [
    ...(user?.role === "admin" ? [{ to: "/admin", label: "Admin panel", icon: ShieldCheck }] : []),
    { to: "/profile", label: "My profile", icon: User },
    { to: "/invitations", label: "Invitations", icon: Ticket },
    { to: "/notifications", label: "Notifications", icon: Bell },
  ];

  return (
    <div className="min-h-screen flex bg-[#FBF2E1] text-[#780000]">
      {/* 240px Desktop Left Sidebar */}
      <aside className="w-[240px] shrink-0 border-r border-[#780000]/15 flex flex-col justify-between p-4 bg-[#FBF2E1] select-none h-screen sticky top-0">
        <div>
          {/* Brand Wordmark */}
          <Link to="/dashboard" className="flex items-center gap-2 px-3 py-3 mb-4">
            <span className="text-xl font-bold tracking-tight text-[#780000]">
              <span className="text-[#F29AB7]">♥</span> FeelTok.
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
                    <span className="flex-1">{item.label}</span>
                    {item.to === "/notifications" && unreadCount > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#F29AB7]/30 text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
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
                    <span className="flex-1">{item.label}</span>
                    {item.to === "/notifications" && unreadCount > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#F29AB7]/30 text-[10px] font-bold flex items-center justify-center">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </div>

        {/* User footer */}
        <div className="space-y-3 pt-4 border-t border-[#780000]/15">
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
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            >
              <Bell size={18} />
              {unreadCount > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#780000] text-[#FBF2E1] text-[9px] font-bold flex items-center justify-center">{unreadCount > 99 ? "99+" : unreadCount}</span>}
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

      {toasts.length > 0 && (
        <aside aria-label="Incoming notifications" aria-live="polite" className="fixed bottom-5 right-5 z-40 flex flex-col gap-3 max-w-sm w-[calc(100vw-40px)]">
          {toasts.map(toast => (
            <div key={toast._id} className="bg-[#FBF2E1] border border-[#780000]/25 shadow-lg rounded-[16px] p-4 flex items-start gap-3">
              <span className="w-9 h-9 rounded-full bg-[#F3D4AB] flex items-center justify-center shrink-0 text-[#780000]">
                <Bell size={16} />
              </span>
              <button type="button" onClick={() => openToast(toast)} className="flex-1 min-w-0 text-left">
                <span className="block text-xs font-bold text-[#780000] break-words">{toast.title}</span>
                <span className="block text-[11px] text-[#780000]/80 mt-0.5 line-clamp-2 break-words">{toast.body}</span>
              </button>
              <button type="button" onClick={() => dismissToast(toast._id)} aria-label="Dismiss notification" className="p-1 text-[#780000]/60 hover:text-[#780000] rounded">
                <X size={14} />
              </button>
            </div>
          ))}
        </aside>
      )}
    </div>
  );
}
