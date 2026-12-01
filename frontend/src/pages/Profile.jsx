import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/notificationContext";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import * as emotionService from "../services/emotionService";
import { toDbEmotionType } from "../utils/emotionUtils";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { preferences } = useNotifications();
  const displayName = user?.displayName || user?.name || "";
  const bio = user?.bio || "";
  const [emotionCounts, setEmotionCounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const totalActivities = emotionCounts.reduce((total, row) => total + (row.count || 0), 0);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await emotionService.getEmotionStats();
        if (data?.stats) {
          setEmotionCounts(data.stats);
        }
      } catch (err) {
        console.error("Failed to fetch profile stats:", err);
        setLoadError("Unable to load emotion counts.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">My profile</h1>
        <p className="text-sm text-[#780000]/80 mt-1">Your feelings. Your personality. Your space.</p>
      </div>

      {/* Cover Banner */}
      <div className="p-8 bg-[#F3D4AB] rounded-[24px] border border-[#780000]/15 relative overflow-hidden flex flex-col sm:flex-row items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-2xl uppercase border-4 border-[#FBF2E1] shrink-0">
          {displayName[0] || "U"}
        </div>
        <div className="text-center sm:text-left">
          <h2 className="text-2xl font-extrabold text-[#780000]">{displayName}</h2>
          <p className="text-xs font-semibold text-[#780000]/70 mt-0.5">{user?.email}</p>
          <p className="text-xs text-[#780000]/90 mt-2 max-w-md whitespace-pre-wrap break-words">
            {bio || "No bio added."}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            Total Hi Six Recorded
          </span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1">{isLoading ? "Loading..." : loadError ? "Unavailable" : totalActivities}</div>
        </div>
        <div className="p-5 bg-white rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            Account Status
          </span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1 capitalize">
            {user?.status}
          </div>
        </div>
      </div>

      {/* Profile editor and recorded emotions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <ProfileEditor key={user._id} user={user} updateProfile={updateProfile} />
        </div>

        {/* Emotion breakdown */}
        <div className="lg:col-span-6 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <h3 className="text-base font-bold text-[#780000]">My Emotion Activity Counts</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {loadError && <p role="alert" className="col-span-full text-xs">{loadError}</p>}
            {isLoading && <p role="status" className="col-span-full text-xs">Loading emotion counts...</p>}
            {!isLoading && !loadError && HI_SIX.map((item) => {
              const dbKey = toDbEmotionType(item.id);
              const matched = emotionCounts.find((s) => s._id === dbKey || s._id === item.id);
              const count = matched ? matched.count : 0;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-[14px] text-center flex flex-col items-center justify-center border border-[#780000]/15"
                  style={{ backgroundColor: item.color + "30" }}
                >
                  <EmotionCharacter id={item.id} size={42} />
                  <span className="text-lg font-extrabold text-[#780000] mt-1">{count}</span>
                  <span className="text-[10px] font-bold text-[#780000]/80">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Notification Preferences Quick Link */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-[#F3D4AB] text-[#780000] flex items-center justify-center shrink-0">
            <Bell size={18} />
          </span>
          <div>
            <h3 className="text-base font-bold text-[#780000]">Notification preferences</h3>
            <p className="text-xs text-[#780000]/75 mt-0.5">
              {preferences?.pauseAll
                ? "All notifications are currently paused."
                : preferences?.browserPush
                  ? "In-app and browser push notifications are enabled."
                  : "Manage activity alerts, pop-ups, browser push, and muted circles."}
            </p>
          </div>
        </div>
        <Link
          to="/notifications/preferences"
          className="px-4 py-2.5 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] text-xs font-bold rounded-[10px]"
        >
          Manage preferences
        </Link>
      </div>
    </div>
  );
}

const profileFields = (user) => ({
  displayName: user.displayName || user.name || "",
  bio: user.bio || "",
  personalStory: user.personalStory || ""
});

function ProfileEditor({ user, updateProfile }) {
  const [form, setForm] = useState(() => profileFields(user));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const saved = profileFields(user);
  const isDirty = Object.keys(form).some((key) => form[key] !== saved[key]);
  const inputClass = "w-full p-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#780000]";

  const changeField = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
    setError("");
    setSuccess("");
  };

  const cancel = () => {
    setForm(profileFields(user));
    setError("");
    setSuccess("");
  };

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (form.displayName.trim().length < 2) {
      setError("Display name must contain 2 to 100 characters.");
      return;
    }
    setIsSaving(true);
    try {
      const updated = await updateProfile(form);
      setForm(profileFields(updated));
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Could not save your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4" aria-busy={isSaving}>
      <h3 className="text-base font-bold text-[#780000]">Edit profile</h3>
      {error && <p role="alert" className="p-3 bg-[#F0D5B2] rounded-[10px] text-xs text-[#780000]">{error}</p>}
      {success && <p role="status" className="p-3 bg-[#A5C9A5]/30 rounded-[10px] text-xs text-[#780000]">{success}</p>}
      <fieldset disabled={isSaving} className="space-y-4 disabled:opacity-70">
        <div>
          <label htmlFor="profile-displayName" className="block text-xs font-bold text-[#780000] mb-1">Display name</label>
          <input id="profile-displayName" name="displayName" autoComplete="name" required minLength={2} maxLength={100}
            value={form.displayName} onChange={changeField} className={inputClass} />
        </div>
        <div>
          <label htmlFor="profile-email" className="block text-xs font-bold text-[#780000] mb-1">Email address</label>
          <input id="profile-email" type="email" value={user.email} readOnly aria-describedby="profile-email-help"
            className={inputClass + " opacity-70"} />
          <p id="profile-email-help" className="text-xs text-[#780000]/70 mt-1">Email cannot be changed here.</p>
        </div>
        <div>
          <label htmlFor="profile-bio" className="block text-xs font-bold text-[#780000] mb-1">About me</label>
          <textarea id="profile-bio" name="bio" rows={3} maxLength={500} value={form.bio} onChange={changeField}
            placeholder="Share a short bio..." className={inputClass + " resize-y"} />
          <p className="text-xs text-[#780000]/60">{form.bio.length}/500 characters</p>
        </div>
        <div>
          <label htmlFor="profile-story" className="block text-xs font-bold text-[#780000] mb-1">Personal story</label>
          <textarea id="profile-story" name="personalStory" rows={5} maxLength={5000} value={form.personalStory}
            onChange={changeField} placeholder="Tell your story..." className={inputClass + " resize-y"} />
          <p className="text-xs text-[#780000]/60">{form.personalStory.length}/5000 characters</p>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={!isDirty || isSaving}
            className="h-[44px] px-5 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed">
            {isSaving ? "Saving..." : "Save changes"}
          </button>
          <button type="button" onClick={cancel} disabled={!isDirty || isSaving}
            className="h-[44px] px-5 border border-[#780000]/30 text-[#780000] font-semibold text-xs rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed">
            Cancel
          </button>
        </div>
      </fieldset>
    </form>
  );
}
