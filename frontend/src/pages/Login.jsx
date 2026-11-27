import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login({ email, password });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Invalid email or password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000] opacity-80">
            YOUR PERSONAL SPACE
          </span>
          <h1 className="text-3xl font-extrabold text-[#780000] mt-1 tracking-tight">
            Welcome back.
          </h1>
          <p className="text-sm text-[#780000] opacity-80 mt-1">
            Your circle is waiting for you.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-sm rounded-[10px] flex items-center gap-2">
            <span className="font-bold">!</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#780000] mb-1.5">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-[48px] px-3.5 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#780000] mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-[48px] px-3.5 pr-10 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#780000] opacity-60 hover:opacity-100"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#780000]">
            <label className="flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded accent-[#780000]"
              />
              <span>Remember me</span>
            </label>
            <Link
              to="/forgot-password"
              className="font-semibold underline hover:opacity-80"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Invitation Callout Card */}
        <div className="p-4 bg-[#F3D4AB] rounded-[16px] border border-[#780000]/15 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#780000]">
            New to FeelTok?
          </p>
          <p className="text-xs text-[#780000] opacity-80 leading-relaxed">
            Join your friends through a personal invitation. FeelTok is an invitation-only community.
          </p>
          <Link
            to="/invitation"
            className="inline-flex items-center justify-center w-full h-[40px] bg-[#FBF2E1] border border-[#780000] text-[#780000] hover:bg-[#780000] hover:text-[#FBF2E1] text-xs font-bold rounded-[8px] transition-colors mt-2"
          >
            I have an invitation
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
