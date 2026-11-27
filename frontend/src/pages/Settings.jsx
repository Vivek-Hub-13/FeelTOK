import { useState } from "react";
import { Check } from "lucide-react";

export default function Settings() {
  const [notifHiSix, setNotifHiSix] = useState(true);
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifGroups, setNotifGroups] = useState(false);
  const [notifEmail, setNotifEmail] = useState(true);
  const [privateProfile, setPrivateProfile] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">Settings</h1>
        <p className="text-sm text-[#780000]/80 mt-1">Make FeelTok work the way you want.</p>
      </div>

      {saved && (
        <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-xs rounded-[10px] flex items-center gap-2 font-bold">
          <Check size={16} />
          <span>Settings saved successfully!</span>
        </div>
      )}

      {/* Notification Preferences */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
        <h2 className="text-base font-bold text-[#780000]">Notifications</h2>
        <div className="space-y-4 divide-y divide-[#780000]/10">
          <div className="pt-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#780000]">Hi Six gestures received</p>
              <p className="text-[11px] text-[#780000]/70">Notify me when someone sends an emotion</p>
            </div>
            <input
              type="checkbox"
              checked={notifHiSix}
              onChange={(e) => { setNotifHiSix(e.target.checked); handleSave(); }}
              className="accent-[#780000] w-4 h-4 cursor-pointer"
            />
          </div>

          <div className="pt-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#780000]">New messages</p>
              <p className="text-[11px] text-[#780000]/70">Notify me on direct or circle conversations</p>
            </div>
            <input
              type="checkbox"
              checked={notifMessages}
              onChange={(e) => { setNotifMessages(e.target.checked); handleSave(); }}
              className="accent-[#780000] w-4 h-4 cursor-pointer"
            />
          </div>

          <div className="pt-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#780000]">Group activity updates</p>
              <p className="text-[11px] text-[#780000]/70">Notify on every circle post</p>
            </div>
            <input
              type="checkbox"
              checked={notifGroups}
              onChange={(e) => { setNotifGroups(e.target.checked); handleSave(); }}
              className="accent-[#780000] w-4 h-4 cursor-pointer"
            />
          </div>

          <div className="pt-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#780000]">Email digest notifications</p>
              <p className="text-[11px] text-[#780000]/70">Weekly summaries of your circles</p>
            </div>
            <input
              type="checkbox"
              checked={notifEmail}
              onChange={(e) => { setNotifEmail(e.target.checked); handleSave(); }}
              className="accent-[#780000] w-4 h-4 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Privacy & Safety */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
        <h2 className="text-base font-bold text-[#780000]">Privacy & Safety</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#780000]">Private profile</p>
            <p className="text-[11px] text-[#780000]/70">Limit visibility strictly to your confirmed connections</p>
          </div>
          <input
            type="checkbox"
            checked={privateProfile}
            onChange={(e) => { setPrivateProfile(e.target.checked); handleSave(); }}
            className="accent-[#780000] w-4 h-4 cursor-pointer"
          />
        </div>
      </div>

      {/* Appearance */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-3">
        <h2 className="text-base font-bold text-[#780000]">Appearance</h2>
        <div className="p-4 bg-[#F3D4AB] rounded-[16px] border border-[#780000]/20 flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold text-[#780000]">Cream Minimal</span>
            <p className="text-[11px] text-[#780000]/80">FeelTok's signature warm Ivory & Gochujang Red theme</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-5 rounded-full bg-[#780000] border border-white"></span>
            <span className="w-5 h-5 rounded-full bg-[#FBF2E1] border border-[#780000]/30"></span>
            <span className="w-5 h-5 rounded-full bg-[#F3D4AB] border border-[#780000]/30"></span>
          </div>
        </div>
      </div>
    </div>
  );
}
