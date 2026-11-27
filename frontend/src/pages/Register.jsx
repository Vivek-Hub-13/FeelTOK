import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [invitationCode, setInvitationCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Require verified invite from Step 1
    const verified = sessionStorage.getItem("feeltok_verified_invite");
    if (!verified) {
      navigate("/invitation", { replace: true });
    } else {
      setInvitationCode(verified);
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!termsAccepted) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        displayName,
        email,
        password,
        invitationCode
      });
      // Clear verified invite from session and redirect to dashboard directly
      sessionStorage.removeItem("feeltok_verified_invite");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Failed to create account. Please check your details.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        {/* Step indicator */}
        <div className="flex items-center justify-between">
          <Link to="/invitation" className="text-xs font-semibold text-[#780000] underline">
            ← Back to Invitation
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-1.5 bg-[#780000] rounded-full"></span>
            <span className="w-6 h-1.5 bg-[#780000] rounded-full"></span>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-[#780000] tracking-tight">
            Make it yours.
          </h1>
          <p className="text-sm text-[#780000] opacity-80 mt-0.5">
            Create your personal FeelTok account.
          </p>
        </div>

        {/* Verified invitation badge */}
        <div className="p-3 bg-[#F0D5B2] rounded-[10px] border border-[#780000]/15 flex items-center justify-between text-xs text-[#780000]">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-[#780000]" />
            <span className="font-semibold">Invitation verified successfully</span>
          </div>
          <span className="font-mono font-bold">{invitationCode}</span>
        </div>

        {error && (
          <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-sm rounded-[10px] flex items-center gap-2">
            <span className="font-bold">!</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#780000] mb-1">
              Full name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full h-[46px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#780000] mb-1">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full h-[46px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#780000] mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full h-[46px] px-3 pr-10 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#780000] opacity-60 hover:opacity-100"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#780000] mb-1">
              Confirm password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full h-[46px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 text-sm font-medium"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2 cursor-pointer text-xs text-[#780000]">
              <input
                type="checkbox"
                required
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="rounded accent-[#780000] mt-0.5"
              />
              <span className="opacity-80 leading-relaxed">
                I agree to the Terms of Service and Privacy Policy.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-2"
          >
            {isSubmitting ? "Creating your account..." : "Create my account"}
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}
