import { useEffect, useState } from "react";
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
  Menu,
  ChevronLeft,
  ChevronRight,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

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

  const renderNavItems = (items, isCompact) =>
    items.map((item) => {
      const Icon = item.icon;
      const showBadge = item.to === "/notifications" && unreadCount > 0;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          title={isCompact ? item.label : undefined}
          onClick={() => setMobileMenuOpen(false)}
          className={({ isActive }) =>
            `relative flex items-center ${isCompact ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2"} text-xs font-semibold rounded-xl transition-all ${
              isActive
                ? "bg-[#FBF2E1] text-[#780000] shadow-sm"
                : "text-[#FBF2E1]/80 hover:bg-white/10 hover:text-[#FBF2E1]"
            }`
          }
        >
          <Icon size={17} className="shrink-0" />
          {!isCompact && <span className="flex-1 truncate">{item.label}</span>}
          {showBadge && (
            isCompact ? (
              <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-[#F29AB7]" />
            ) : (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#F29AB7] text-[#780000] text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )
          )}
        </NavLink>
      );
    });

  const renderSidebar = ({ isMobile = false, isCompact = false }) => (
    <div className="flex flex-col justify-between h-full">
      <div className="overflow-y-auto pr-0.5">
        {/* Brand Header + Collapse/Close Button */}
        <div className={`flex items-center ${isCompact ? "justify-center flex-col gap-2" : "justify-between"} px-2 py-2 mb-4 border-b border-white/10 pb-3`}>
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2"
            title="FeelTok"
          >
            <span className="w-8 h-8 rounded-xl bg-[#FBF2E1] text-[#780000] flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm">
              <span className="text-[#F29AB7]">♥</span>
            </span>
            {!isCompact && (
              <span className="text-lg font-extrabold tracking-tight text-[#FBF2E1]">
                FeelTok.
              </span>
            )}
          </Link>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-[#FBF2E1]/80 hover:text-[#FBF2E1] hover:bg-white/10"
            >
              <X size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded-lg text-[#FBF2E1]/75 hover:text-[#FBF2E1] hover:bg-white/10 transition-colors"
            >
              {isCompact ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          )}
        </div>

        {/* WORKSPACE SECTION */}
        <div className="mb-5">
          {!isCompact && (
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#F3D4AB]/70">
              Workspace
            </span>
          )}
          <nav className="mt-1.5 space-y-1">{renderNavItems(workspaceNav, isCompact)}</nav>
        </div>

        {/* PERSONAL SECTION */}
        <div className="pt-3 border-t border-white/10">
          {!isCompact && (
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#F3D4AB]/70">
              Personal
            </span>
          )}
          <nav className="mt-1.5 space-y-1">{renderNavItems(personalNav, isCompact)}</nav>
        </div>
      </div>

      {/* Rounded Bottom User Card (matches reference rail & expanded sidebar) */}
      <div className="pt-3 shrink-0">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2 pt-2 border-t border-white/10">
            <Link
              to="/profile"
              title={user?.displayName || "My Account"}
              className="w-9 h-9 rounded-full bg-[#FBF2E1] text-[#780000] flex items-center justify-center font-bold text-xs uppercase shadow-sm"
            >
              {user?.displayName?.[0] || "U"}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl text-[#FBF2E1]/75 hover:text-[#FBF2E1] hover:bg-white/10"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <div className="bg-[#FBF2E1] text-[#780000] rounded-2xl p-2.5 flex items-center justify-between gap-2 shadow-sm">
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 min-w-0 flex-1"
            >
              <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {user?.displayName?.[0] || "U"}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#780000] truncate">
                  {user?.displayName || "My Account"}
                </p>
                <p className="text-[10px] text-[#780000]/70 truncate">
                  {user?.email || ""}
                </p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-[#780000]/70 hover:text-[#780000] p-1.5 rounded-lg hover:bg-[#F3D4AB]/60 shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FBF2E1] md:bg-[#780000] text-[#780000]">
      {/* Desktop Collapsible Rail / Sidebar */}
      <aside
        className={`hidden md:flex ${
          collapsed ? "w-[76px]" : "w-[236px]"
        } shrink-0 flex-col p-3 bg-[#780000] select-none h-screen sticky top-0 transition-[width] duration-200`}
      >
        {renderSidebar({ isMobile: false, isCompact: collapsed })}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative w-[264px] max-w-[84vw] h-full bg-[#780000] p-3.5 shadow-2xl select-none z-10"
          >
            {renderSidebar({ isMobile: true, isCompact: false })}
          </aside>
        </div>
      )}

      {/* Framed Rounded Workspace Container */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#FBF2E1] md:my-2 md:mr-2 md:rounded-[26px] md:shadow-xl overflow-x-clip">
        <header className="h-[64px] md:h-[70px] border-b border-[#780000]/12 px-4 md:px-8 flex items-center justify-between bg-[#FBF2E1] shrink-0 sticky top-0 z-20 md:rounded-t-[26px]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 -ml-1 rounded-xl bg-[#780000] text-[#FBF2E1] hover:bg-[#5f0000] transition-colors"
            >
              <Menu size={18} />
            </button>
            <div className="text-xs font-semibold text-[#780000]/70 flex items-center gap-1.5 truncate">
              <span className="md:hidden font-extrabold text-[#780000]">
                <span className="text-[#F29AB7]">♥</span> FeelTok
              </span>
              <span className="hidden md:inline">FeelTok</span>
              <span>/</span>
              <span className="text-[#780000] font-bold truncate">{getPageTitle()}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-4 shrink-0">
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

        <main className="flex-1 p-4 md:p-8 max-w-[1240px] w-full mx-auto">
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
