import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bell, BellOff, RotateCcw, Users2 } from "lucide-react";
import { useNotifications } from "../context/notificationContext";
import { getGroups } from "../services/groupService";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "../utils/notificationUtils";

const CATEGORY_TOGGLES = [
  {
    key: "emotions",
    label: "Hi Six emotions received",
    description: "Notify me when someone sends Love, Gratitude, Apology, Appreciation, Mindfulness, or Thank you."
  },
  {
    key: "groupMessages",
    label: "Circle messages",
    description: "Notify me when a circle member sends a text or Hi Six message in a group."
  },
  {
    key: "groupInvites",
    label: "Added to a circle",
    description: "Notify me when someone adds me to a new circle."
  },
  {
    key: "invitations",
    label: "Invitation redemptions",
    description: "Notify me when someone joins FeelTok using one of my invitation codes."
  }
];

function Switch({ id, checked, disabled, onChange, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-[#780000] disabled:opacity-50 ${
        checked ? "bg-[#780000] border-[#780000]" : "bg-[#FBF2E1] border-[#780000]/35"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
          checked ? "translate-x-6 bg-[#FBF2E1]" : "translate-x-1 bg-[#780000]/60"
        }`}
      />
    </button>
  );
}

export default function NotificationPreferences() {
  const {
    preferences,
    preferencesLoading,
    updatePreferences,
    browserPermission,
    requestBrowserPush
  } = useNotifications();
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    getGroups()
      .then(rows => {
        if (live) {
          setGroups(rows);
          setGroupsError("");
        }
      })
      .catch(err => {
        if (live) setGroupsError(err.message || "Unable to load your circles.");
      })
      .finally(() => {
        if (live) setGroupsLoading(false);
      });
    return () => { live = false; };
  }, []);

  const savePatch = async (patch, message = "Notification preferences saved.") => {
    setError("");
    setStatus("");
    try {
      await updatePreferences(patch);
      setStatus(message);
    } catch (err) {
      setError(err.message || "Could not update notification preferences.");
    }
  };

  const toggleBrowserPush = async nextValue => {
    setError("");
    setStatus("");
    if (!nextValue) {
      await savePatch({ browserPush: false }, "Browser push notifications turned off.");
      return;
    }
    try {
      const result = await requestBrowserPush();
      if (result.permission === "unsupported") {
        setError("This browser does not support desktop push notifications.");
      } else if (result.permission === "denied") {
        setError("Browser notifications are blocked in your browser settings. Allow notifications for this site to enable them.");
      } else if (result.permission === "granted") {
        setStatus("Browser push notifications enabled.");
      } else {
        setStatus("Permission request dismissed. Browser push remains off.");
      }
    } catch (err) {
      setError(err.message || "Could not enable browser push notifications.");
    }
  };

  const toggleGroupMute = async groupId => {
    const normalizedId = groupId.toLowerCase();
    const muted = preferences.mutedGroupIds || [];
    const nextMuted = muted.includes(normalizedId)
      ? muted.filter(id => id !== normalizedId)
      : [...muted, normalizedId];
    await savePatch(
      { mutedGroupIds: nextMuted },
      muted.includes(normalizedId) ? "Circle notifications unmuted." : "Circle notifications muted."
    );
  };

  const resetDefaults = async () => {
    await savePatch(DEFAULT_NOTIFICATION_PREFERENCES, "Notification preferences reset to defaults.");
  };

  const paused = Boolean(preferences?.pauseAll);
  const browserPushActive = Boolean(preferences?.browserPush && browserPermission === "granted");

  return (
    <div className="space-y-6 text-[#780000]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/notifications" className="inline-flex items-center gap-1.5 text-xs font-bold opacity-75 hover:opacity-100 mb-2">
            <ArrowLeft size={14} />Back to notifications
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight">Notification preferences</h1>
          <p className="text-sm opacity-80 mt-1">Choose which activities notify you and how real-time push alerts appear.</p>
        </div>
        <button
          type="button"
          onClick={resetDefaults}
          disabled={preferencesLoading}
          className="flex items-center gap-2 text-xs font-bold border border-[#780000]/30 rounded-[10px] px-4 py-3 hover:bg-[#F3D4AB]/60 disabled:opacity-40"
        >
          <RotateCcw size={15} />Reset to defaults
        </button>
      </div>

      {error && <p role="alert" className="p-3 bg-[#F0D5B2] rounded-[12px] text-xs font-semibold">{error}</p>}
      {status && <p role="status" className="p-3 bg-[#A5C9A5]/30 rounded-[12px] text-xs font-semibold">{status}</p>}

      {/* Master Pause */}
      <section className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-full bg-[#FBF2E1] flex items-center justify-center shrink-0">
            {paused ? <BellOff size={18} /> : <Bell size={18} />}
          </span>
          <div>
            <h2 className="text-base font-bold">Pause all notifications</h2>
            <p className="text-xs opacity-80 mt-1">
              Temporarily stop generating new notifications, pop-ups, and browser alerts across all categories.
            </p>
          </div>
        </div>
        <Switch
          id="pref-pauseAll"
          label="Pause all notifications"
          checked={paused}
          disabled={preferencesLoading}
          onChange={value => savePatch({ pauseAll: value }, value ? "All notifications paused." : "Notifications resumed.")}
        />
      </section>

      {/* Category Preferences */}
      <section className={`p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4 ${paused ? "opacity-65" : ""}`}>
        <div>
          <h2 className="text-base font-bold">Activity &amp; message categories</h2>
          <p className="text-xs opacity-75 mt-1">Control which FeelTok events create notifications in your feed.</p>
        </div>
        <div className="divide-y divide-[#780000]/10">
          {CATEGORY_TOGGLES.map(item => (
            <div key={item.key} className="py-4 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
              <div>
                <label htmlFor={`pref-${item.key}`} className="block text-xs font-bold cursor-pointer">
                  {item.label}
                </label>
                <p className="text-xs opacity-75 mt-0.5">{item.description}</p>
              </div>
              <Switch
                id={`pref-${item.key}`}
                label={item.label}
                checked={Boolean(preferences?.[item.key])}
                disabled={preferencesLoading || paused}
                onChange={value => savePatch({ [item.key]: value })}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Push Delivery Channels */}
      <section className={`p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4 ${paused ? "opacity-65" : ""}`}>
        <div>
          <h2 className="text-base font-bold">Push &amp; alert delivery</h2>
          <p className="text-xs opacity-75 mt-1">Choose how incoming real-time notifications are surfaced while you are signed in.</p>
        </div>
        <div className="divide-y divide-[#780000]/10">
          <div className="py-4 first:pt-1 flex items-center justify-between gap-4">
            <div>
              <label htmlFor="pref-inAppToasts" className="block text-xs font-bold cursor-pointer">
                In-app pop-up alerts
              </label>
              <p className="text-xs opacity-75 mt-0.5">
                Show a temporary alert banner inside FeelTok when a new activity or message arrives.
              </p>
            </div>
            <Switch
              id="pref-inAppToasts"
              label="In-app pop-up alerts"
              checked={Boolean(preferences?.inAppToasts)}
              disabled={preferencesLoading || paused}
              onChange={value => savePatch({ inAppToasts: value })}
            />
          </div>

          <div className="py-4 last:pb-1 flex items-center justify-between gap-4">
            <div>
              <label htmlFor="pref-browserPush" className="block text-xs font-bold cursor-pointer">
                Browser push notifications
              </label>
              <p className="text-xs opacity-75 mt-0.5">
                Display native browser notifications when FeelTok is open in a background tab.
              </p>
              <p className="text-[11px] font-semibold mt-1 opacity-75">
                Browser permission:{" "}
                {browserPermission === "granted"
                  ? "Granted"
                  : browserPermission === "denied"
                    ? "Blocked in browser settings"
                    : browserPermission === "unsupported"
                      ? "Unsupported in this browser"
                      : "Not requested yet"}
              </p>
            </div>
            <Switch
              id="pref-browserPush"
              label="Browser push notifications"
              checked={browserPushActive}
              disabled={preferencesLoading || paused || browserPermission === "unsupported"}
              onChange={toggleBrowserPush}
            />
          </div>
        </div>
      </section>

      {/* Per-circle Mute */}
      <section className={`p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4 ${paused ? "opacity-65" : ""}`}>
        <div className="flex items-center gap-2">
          <Users2 size={18} />
          <div>
            <h2 className="text-base font-bold">Muted circles</h2>
            <p className="text-xs opacity-75 mt-0.5">
              Mute notifications from specific circles without leaving them. You can still read messages in Messages.
            </p>
          </div>
        </div>
        {groupsLoading && <p role="status" className="text-xs opacity-75">Loading your circles…</p>}
        {groupsError && <p role="alert" className="text-xs">{groupsError}</p>}
        {!groupsLoading && !groupsError && !groups.length && (
          <p className="text-xs opacity-70">You don’t belong to any circles yet.</p>
        )}
        {!groupsLoading && !groupsError && groups.length > 0 && (
          <ul className="divide-y divide-[#780000]/10">
            {groups.map(group => {
              const isMuted = (preferences?.mutedGroupIds || []).includes(group._id.toLowerCase());
              return (
                <li key={group._id} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{group.name}</p>
                    <p className="text-[11px] opacity-70">{group.memberCount} members · {isMuted ? "Muted" : "Notifications active"}</p>
                  </div>
                  <button
                    type="button"
                    disabled={preferencesLoading || paused}
                    onClick={() => toggleGroupMute(group._id)}
                    className={`px-3 py-2 rounded-[10px] text-xs font-bold border transition-colors disabled:opacity-40 ${
                      isMuted
                        ? "bg-[#780000] text-[#FBF2E1] border-[#780000]"
                        : "border-[#780000]/30 hover:bg-[#F3D4AB]/60"
                    }`}
                  >
                    {isMuted ? "Unmute" : "Mute"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
