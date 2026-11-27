import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Ticket, Shield, ArrowRight } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import api from "../services/api";

export default function Invitation() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const navigate = useNavigate();

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!code.trim()) {
      setError("Please enter your invitation code.");
      return;
    }

    setError("");
    setIsValidating(true);

    try {
      const response = await api.post("/invitations/verify", { code: code.trim() });
      if (response.data?.success) {
        // Save verified code in sessionStorage and proceed to register step 2
        sessionStorage.setItem("feeltok_verified_invite", response.data.code);
        navigate("/register");
      }
    } catch (err) {
      setError(err.message || "Invalid or expired invitation code. Please request an invitation from a member.");
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        {/* Step indicator */}
        <div className="flex items-center justify-between">
          <Link to="/login" className="text-xs font-semibold text-[#780000] underline">
            ← Back to Login
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-1.5 bg-[#780000] rounded-full"></span>
            <span className="w-6 h-1.5 bg-[#F0D5B2] rounded-full"></span>
          </div>
        </div>

        {/* Heading with ticket tile */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[#F3D4AB] rounded-[14px] flex items-center justify-center text-[#780000] shrink-0">
            <Ticket size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#780000] tracking-tight">
              You're invited.
            </h1>
            <p className="text-sm text-[#780000] opacity-80 mt-0.5">
              Enter your personal invitation code.
            </p>
          </div>
        </div>

        {/* Shield Callout */}
        <div className="p-4 bg-[#F0D5B2] rounded-[16px] border border-[#780000]/15 flex items-start gap-3">
          <Shield size={20} className="text-[#780000] shrink-0 mt-0.5" />
          <div className="text-xs text-[#780000] space-y-0.5">
            <p className="font-bold">An invitation-only community</p>
            <p className="opacity-80 leading-relaxed">
              Join through a personal invitation from an existing member to build meaningful, intentional connections.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-sm rounded-[10px] flex items-center gap-2">
            <span className="font-bold">!</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#780000] mb-1.5">
              Invitation code
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. FEEL2026 or FEEL-8K2M"
              className="w-full h-[48px] px-3.5 bg-[#FBF2E1] text-[#780000] uppercase tracking-wider font-mono border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={isValidating}
            className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isValidating ? "Validating code..." : "Verify & continue"}
            <ArrowRight size={16} />
          </button>
        </form>

        <p className="text-xs text-center text-[#780000] opacity-80 leading-relaxed pt-2">
          Don't have an invitation? Ask an existing FeelTok member to invite you.
        </p>
      </div>
    </AuthLayout>
  );
}
