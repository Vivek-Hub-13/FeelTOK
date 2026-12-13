import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  Activity, AlertTriangle, Check, CheckCircle2,
  ChevronLeft, ChevronRight, Clock3, Eye, FileText, Heart,
  LayoutDashboard, LogOut, Menu, MessageSquare, Search,
  ShieldCheck, ShieldOff, Users, X, RefreshCw
} from "lucide-react";
import * as adminService from "../services/adminService";

const emotionLabel = (value = "") => value.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
const dateLabel = value => value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
const initials = value => (value || "U").split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

function StatCard({ title, value, hint, icon: Icon, tone = "rose" }) {
  const tones = { rose: "bg-rose-50 text-rose-700", violet: "bg-violet-50 text-violet-700", amber: "bg-amber-50 text-amber-700", green: "bg-emerald-50 text-emerald-700" };
  return <div className="admin-stat"><div className="flex items-start justify-between"><div><p className="text-sm text-slate-500">{title}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{Number(value || 0).toLocaleString()}</p></div><span className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={21}/></span></div><p className="mt-4 text-xs text-slate-500">{hint}</p></div>;
}

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [content, setContent] = useState([]);
  const [search, setSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [userPages, setUserPages] = useState(1);
  const [contentStatus, setContentStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [toast, setToast] = useState("");

  const loadOverview = useCallback(async () => {
    const data = await adminService.getAdminOverview();
    setOverview(data.overview);
  }, []);
  const loadUsers = useCallback(async () => {
    const data = await adminService.getAdminUsers({ page: userPage, limit: 10, search });
    setUsers(data.users || []); setUserPages(data.pagination?.pages || 1);
  }, [userPage, search]);
  const loadContent = useCallback(async () => {
    const data = await adminService.getAdminContent(contentStatus);
    setContent(data.content || []);
  }, [contentStatus]);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { await Promise.all([loadOverview(), loadUsers(), loadContent()]); }
    catch (err) { setError(err.message || "Could not load admin data. Check that the API and database are running."); }
    finally { setLoading(false); }
  }, [loadOverview, loadUsers, loadContent]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await Promise.all([loadOverview(), loadUsers(), loadContent()]);
        if (active) setError("");
      } catch (err) {
        if (active) setError(err.message || "Could not load admin data. Check that the API and database are running.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [loadOverview, loadUsers, loadContent]);
  useEffect(() => {
    if (!mobileNav) return;
    const onKeyDown = (e) => { if (e.key === "Escape") setMobileNav(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNav]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 2600); return () => clearTimeout(timer); }, [toast]);

  const activityRows = useMemo(() => (overview?.recentEmotions || []).map(item => ({
    id: item._id, person: item.userId?.displayName || item.userId?.name || "Member", type: emotionLabel(item.emotionType),
    date: item.createdAt, message: item.message
  })), [overview]);

  const changeUserStatus = async (person) => {
    const next = person.status === "active" ? "suspended" : "active";
    if (!window.confirm(`${next === "suspended" ? "Suspend" : "Activate"} ${person.displayName || person.name}?`)) return;
    setBusyId(String(person._id));
    try { const result = await adminService.updateAdminUserStatus(person._id, next); setToast(result.message); await Promise.all([loadUsers(), loadOverview()]); }
    catch (err) { setToast(err.message || "Unable to update account."); }
    finally { setBusyId(""); }
  };

  const moderate = async (item, action) => {
    setBusyId(String(item._id));
    try { const result = await adminService.moderateAdminContent(item.contentType, item._id, action); setToast(result.message); await Promise.all([loadContent(), loadOverview()]); }
    catch (err) { setToast(err.message || "Unable to update content."); }
    finally { setBusyId(""); }
  };

  const doLogout = async () => { try { await logout(); navigate("/login"); } catch (err) { setToast(err.message || "Could not sign out."); } };

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "users", label: "User management", icon: Users },
    { id: "moderation", label: "Content moderation", icon: ShieldCheck }
  ];

  const renderAdminSidebar = ({ isMobile = false, isCompact = false }) => (
    <div className="flex flex-col justify-between h-full">
      <div className="overflow-y-auto pr-0.5">
        <div className={`flex items-center ${isCompact ? "justify-center flex-col gap-2" : "justify-between"} px-2 py-2 mb-4 border-b border-white/10 pb-3`}>
          <button
            type="button"
            onClick={() => { setTab("overview"); setMobileNav(false); }}
            className="flex items-center gap-2 text-left"
            title="FeelTOK Super Admin"
          >
            <span className="w-8 h-8 rounded-xl bg-[#FBF2E1] text-[#780000] flex items-center justify-center font-extrabold text-sm shrink-0 shadow-sm">
              <Heart size={16} fill="#F29AB7" className="text-[#F29AB7]" />
            </span>
            {!isCompact && (
              <span className="leading-tight">
                <strong className="block text-base font-extrabold tracking-tight text-[#FBF2E1]">FeelTOK</strong>
                <small className="block text-[9px] font-bold tracking-widest text-[#F3D4AB]/80 uppercase">Super Admin</small>
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileNav(false)}
              aria-label="Close admin navigation"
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

        <div className="mb-4">
          {!isCompact && (
            <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-[#F3D4AB]/70">
              Workspace
            </span>
          )}
          <nav className="mt-1.5 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              const hasPending = item.id === "moderation" && overview?.pendingContent > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCompact ? item.label : undefined}
                  onClick={() => { setTab(item.id); setMobileNav(false); }}
                  className={`relative w-full flex items-center ${isCompact ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2"} text-xs font-semibold rounded-xl transition-all ${
                    isActive
                      ? "bg-[#FBF2E1] text-[#780000] shadow-sm"
                      : "text-[#FBF2E1]/80 hover:bg-white/10 hover:text-[#FBF2E1]"
                  }`}
                >
                  <Icon size={17} className="shrink-0" />
                  {!isCompact && <span className="flex-1 text-left truncate">{item.label}</span>}
                  {hasPending && (
                    isCompact ? (
                      <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-[#F29AB7]" />
                    ) : (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#F29AB7] text-[#780000] text-[10px] font-bold flex items-center justify-center">
                        {overview.pendingContent}
                      </span>
                    )
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-white/10">
          <Link
            to="/dashboard"
            title={isCompact ? "User Workspace" : undefined}
            onClick={() => setMobileNav(false)}
            className={`flex items-center ${isCompact ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2"} text-xs font-semibold rounded-xl text-[#FBF2E1]/80 hover:bg-white/10 hover:text-[#FBF2E1] transition-all`}
          >
            <ChevronLeft size={16} className="shrink-0" />
            {!isCompact && <span className="truncate">Back to FeelTok App</span>}
          </Link>
        </div>
      </div>

      <div className="pt-3 shrink-0">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2 pt-2 border-t border-white/10">
            <div
              title={user?.displayName || user?.name || "Administrator"}
              className="w-9 h-9 rounded-full bg-[#FBF2E1] text-[#780000] flex items-center justify-center font-bold text-xs uppercase shadow-sm"
            >
              {initials(user?.displayName || user?.name)}
            </div>
            <button
              type="button"
              onClick={doLogout}
              className="p-2 rounded-xl text-[#FBF2E1]/75 hover:text-[#FBF2E1] hover:bg-white/10"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <div className="bg-[#FBF2E1] text-[#780000] rounded-2xl p-2.5 flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {initials(user?.displayName || user?.name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#780000] truncate">
                  {user?.displayName || user?.name || "Administrator"}
                </p>
                <p className="text-[10px] text-[#780000]/70 truncate">Super Admin</p>
              </div>
            </div>
            <button
              type="button"
              onClick={doLogout}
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

  return <div className="min-h-screen flex bg-[#FBF2E1] md:bg-[#780000] text-[#780000]">
    <aside className={`hidden md:flex ${collapsed ? "w-[76px]" : "w-[236px]"} shrink-0 flex-col p-3 bg-[#780000] select-none h-screen sticky top-0 transition-[width] duration-200`}>
      {renderAdminSidebar({ isMobile: false, isCompact: collapsed })}
    </aside>

    {mobileNav && (
      <div className="fixed inset-0 z-50 md:hidden flex">
        <button
          type="button"
          aria-label="Close navigation backdrop"
          onClick={() => setMobileNav(false)}
          className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        />
        <aside aria-label="Mobile admin navigation" className="relative w-[264px] max-w-[84vw] h-full bg-[#780000] p-3.5 shadow-2xl select-none z-10">
          {renderAdminSidebar({ isMobile: true, isCompact: false })}
        </aside>
      </div>
    )}

    <main className="flex-1 flex flex-col min-w-0 bg-[#FBF2E1] md:my-2 md:mr-2 md:rounded-[26px] md:shadow-xl overflow-x-clip">
      <header className="h-[64px] md:h-[70px] border-b border-[#780000]/12 px-4 md:px-8 flex items-center justify-between bg-[#FBF2E1] shrink-0 sticky top-0 z-20 md:rounded-t-[26px]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 -ml-1 rounded-xl bg-[#780000] text-[#FBF2E1] hover:bg-[#5f0000] transition-colors"
          >
            <Menu size={18} />
          </button>
          <div className="text-xs font-semibold text-[#780000]/70 flex items-center gap-1.5 truncate">
            <span>FeelTOK Admin</span>
            <span>/</span>
            <b className="text-[#780000] truncate">{navItems.find(item => item.id === tab)?.label}</b>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="admin-live-dot" />
          <span className="hidden sm:inline text-[11px] font-bold tracking-wider text-[#780000]/70">ADMIN WORKSPACE</span>
          <button className="admin-refresh" onClick={refresh} title="Refresh data" aria-label="Refresh data">
            <RefreshCw size={16} />
          </button>
        </div>
      </header>
      <div className="admin-content">
        <div className="admin-heading-row"><div><p className="admin-eyebrow">FEELTOK ADMINISTRATION</p><h1>{tab === "overview" ? "Dashboard overview" : tab === "users" ? "User management" : "Content moderation"}</h1><p className="admin-subtitle">{tab === "overview" ? "A clear view of your community and platform activity." : tab === "users" ? "Review registered members and manage account access." : "Review community content and take moderation actions."}</p></div><div className="admin-date"><Clock3 size={15}/>{new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</div></div>
        {error && <div className="admin-error"><AlertTriangle size={18}/><div><b>Unable to load live data</b><p>{error}</p><small>Confirm the backend is running and your signed-in account has the admin role.</small></div><button onClick={refresh}>Retry</button></div>}
        {loading && !overview ? <div className="admin-loading"><div className="admin-spinner"/>Loading administration data…</div> : <>
          {tab === "overview" && <>
            <div className="admin-stat-grid">
              <StatCard title="Registered users" value={overview?.totalUsers} hint={`${overview?.activeUsers || 0} active accounts`} icon={Users} tone="rose"/>
              <StatCard title="Hi Six activities" value={overview?.totalEmotions} hint="Positive emotion messages sent" icon={Heart} tone="violet"/>
              <StatCard title="Group messages" value={overview?.totalMessages} hint={`${overview?.totalGroups || 0} active and archived groups`} icon={MessageSquare} tone="green"/>
              <StatCard title="Pending moderation" value={overview?.pendingContent} hint="Items awaiting administrator review" icon={AlertTriangle} tone="amber"/>
            </div>
            <div className="admin-overview-grid"><section className="admin-panel"><div className="admin-panel-head"><div><h2>Recent member registrations</h2><p>Latest accounts created on FeelTOK</p></div><button onClick={() => setTab("users")}>View all <ChevronRight size={15}/></button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>MEMBER</th><th>ROLE</th><th>STATUS</th><th>JOINED</th></tr></thead><tbody>{(overview?.recentUsers || []).map(person => <tr key={person._id}><td><div className="admin-person"><span className="admin-avatar small">{initials(person.displayName || person.name)}</span><div><b>{person.displayName || person.name}</b><small>{person.email}</small></div></div></td><td><span className="admin-role">{person.role}</span></td><td><span className={`admin-status ${person.status}`}>{person.status}</span></td><td>{dateLabel(person.createdAt)}</td></tr>)}{!overview?.recentUsers?.length && <tr><td colSpan="4" className="admin-empty">No registered members found.</td></tr>}</tbody></table></div></section>
              <section className="admin-panel"><div className="admin-panel-head"><div><h2>Community snapshot</h2><p>Account health at a glance</p></div><Activity size={19} className="text-rose-700"/></div><div className="admin-health"><div className="admin-health-line"><span>Active accounts</span><b>{overview?.activeUsers || 0}</b></div><div className="admin-progress"><span style={{ width: `${overview?.totalUsers ? (overview.activeUsers / overview.totalUsers) * 100 : 0}%` }}/></div><div className="admin-health-line"><span>Suspended accounts</span><b>{overview?.suspendedUsers || 0}</b></div><div className="admin-health-line"><span>All group spaces</span><b>{overview?.totalGroups || 0}</b></div><div className="admin-health-line"><span>Content awaiting review</span><b className="text-amber-700">{overview?.pendingContent || 0}</b></div></div><button className="admin-wide-action" onClick={() => setTab("moderation")}>Open moderation queue <ChevronRight size={16}/></button></section></div>
            <section className="admin-panel mt-5"><div className="admin-panel-head"><div><h2>Latest Hi Six activity</h2><p>Recent positive messages shared by members</p></div><span className="admin-soft-tag">ACTIVITY FEED</span></div><div className="admin-activity-list">{activityRows.map(row => <div className="admin-activity" key={row.id}><span className="admin-activity-icon"><Heart size={17}/></span><div className="min-w-0 flex-1"><b>{row.person} <span>sent {row.type}</span></b><p>{row.message}</p></div><time>{dateLabel(row.date)}</time></div>)}{!activityRows.length && <div className="admin-empty">No activity has been recorded yet.</div>}</div></section>
          </>}

          {tab === "users" && <section className="admin-panel"><div className="admin-panel-head admin-users-head"><div><h2>Registered members</h2><p>Search members and manage account access.</p></div><span className="admin-soft-tag">{users.length} SHOWN</span></div><div className="admin-toolbar"><div className="admin-search"><Search size={17}/><input value={search} onChange={e => { setSearch(e.target.value); setUserPage(1); }} placeholder="Search by name or email…"/></div><button className="admin-outline-button" onClick={loadUsers}><RefreshCw size={15}/> Refresh</button></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>MEMBER</th><th>EMAIL</th><th>ROLE</th><th>STATUS</th><th>JOINED</th><th>ACTION</th></tr></thead><tbody>{users.map(person => <tr key={person._id}><td><div className="admin-person"><span className="admin-avatar small">{initials(person.displayName || person.name)}</span><b>{person.displayName || person.name}</b></div></td><td>{person.email}</td><td><span className="admin-role">{person.role}</span></td><td><span className={`admin-status ${person.status}`}>{person.status}</span></td><td>{dateLabel(person.createdAt)}</td><td><button disabled={busyId === String(person._id) || String(person._id) === String(user?._id)} className={`admin-action-button ${person.status === "active" ? "danger" : "success"}`} onClick={() => changeUserStatus(person)}>{person.status === "active" ? <><ShieldOff size={14}/> Suspend</> : <><Check size={14}/> Activate</>}</button></td></tr>)}{!users.length && <tr><td colSpan="6" className="admin-empty">No members match this search.</td></tr>}</tbody></table></div><div className="admin-pagination"><span>Page {userPage} of {Math.max(1, userPages)}</span><div><button disabled={userPage <= 1} onClick={() => setUserPage(p => p - 1)}><ChevronLeft size={16}/></button><button disabled={userPage >= userPages} onClick={() => setUserPage(p => p + 1)}><ChevronRight size={16}/></button></div></div></section>}

          {tab === "moderation" && <section className="admin-panel"><div className="admin-panel-head admin-users-head"><div><h2>Content review queue</h2><p>Review Hi Six activities and group messages.</p></div><span className="admin-soft-tag">{content.length} ITEMS</span></div><div className="admin-toolbar"><div className="admin-filter-label"><FileText size={16}/> Filter content</div><select className="admin-select" value={contentStatus} onChange={e => setContentStatus(e.target.value)}><option value="all">All content</option><option value="pending">Pending review</option><option value="approved">Approved</option><option value="hidden">Hidden</option></select><button className="admin-outline-button" onClick={loadContent}><RefreshCw size={15}/> Refresh</button></div><div className="admin-moderation-list">{content.map(item => <article className="admin-content-card" key={`${item.contentType}-${item._id}`}><div className="flex items-start gap-3"><span className={`admin-content-icon ${item.contentType}`} >{item.contentType === "emotion" ? <Heart size={18}/> : <MessageSquare size={18}/>}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-slate-900">{item.author}</b><span className="admin-role">{item.contentType === "emotion" ? `Hi Six · ${emotionLabel(item.emotionType)}` : "Group message"}</span><span className={`admin-status ${item.moderationStatus || "approved"}`}>{item.moderationStatus || "approved"}</span></div><p className="admin-content-context">{item.context} · {dateLabel(item.createdAt)}</p><div className="admin-content-text">{item.text}</div>{item.moderationNote && <small className="text-slate-500">Moderator note: {item.moderationNote}</small>}</div></div><div className="admin-content-actions"><button disabled={busyId === String(item._id) || item.moderationStatus === "approved"} className="admin-action-button success" onClick={() => moderate(item, "approve")}><CheckCircle2 size={15}/> Approve</button><button disabled={busyId === String(item._id) || item.moderationStatus === "hidden"} className="admin-action-button danger" onClick={() => moderate(item, "hide")}><Eye size={15}/> Hide content</button></div></article>)}{!content.length && <div className="admin-empty large"><ShieldCheck size={30}/><b>You're all caught up</b><span>No content matches this filter.</span></div>}</div></section>}
        </>}
        <footer className="admin-footer"><span>© {new Date().getFullYear()} FeelTOK · Super Admin</span><span><ShieldCheck size={14}/> Protected administrator area</span></footer>
      </div>
    </main>
    {toast && <div className="admin-toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
