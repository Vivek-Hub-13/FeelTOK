import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

export default function ResetPassword() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1500);
    }, 600);
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <Link to="/login" className="text-xs font-semibold text-[#780000] underline">
          ← Back to Login
        </Link>

        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-[#F3D4AB] rounded-[14px] flex items-center justify-center text-[#780000] shrink-0">
            <Lock size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#780000] tracking-tight">
              A fresh start.
            </h1>
            <p className="text-sm text-[#780000] opacity-80 mt-0.5">
              Choose a new password for your account.
            </p>
          </div>
        </div>

        {success ? (
          <div className="p-4 bg-[#F0D5B2] rounded-[14px] border border-[#780000]/15 text-xs text-[#780000] space-y-2">
            <p className="font-bold">Password reset successfully!</p>
            <p className="opacity-80">Redirecting to login...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-sm rounded-[10px]">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#780000] mb-1.5">
                New password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-[48px] px-3.5 pr-10 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#780000] opacity-60 hover:opacity-100"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#780000] mb-1.5">
                Confirm new password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="w-full h-[48px] px-3.5 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Resetting..." : "Reset password"}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
