import { useState, useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/useAuth";
import { verifyInvitation } from "../services/authService";

export default function Register() {
  const code = useLocation().state?.invitationCode;
  if (typeof code !== "string" || !code.trim()) {
    return <Navigate to="/invitation" replace />;
  }
  return <VerifiedRegistration key={code} invitationCode={code} />;
}

function VerifiedRegistration({ invitationCode }) {
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let timer;
    verifyInvitation(invitationCode).then((data) => {
      if (cancelled) return;
      setVerified(true);
      timer = setTimeout(() => {
        setVerified(false);
        setError("Your invitation has expired. Please request a new code.");
      }, Math.max(0, new Date(data.expiresAt).getTime() - Date.now()));
    }).catch((err) => {
      if (!cancelled) setError(err.message || "Could not verify your invitation.");
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [invitationCode]);

  if (!verified) {
    return (
      <AuthLayout>
        <div className="space-y-4 text-[#780000]">
          <h1 className="text-2xl font-extrabold">Invitation verification</h1>
          <p role={error ? "alert" : "status"}>{error || "Checking your invitation..."}</p>
          {error && <Link to="/invitation" replace className="text-sm font-semibold underline">Enter another invitation code</Link>}
        </div>
      </AuthLayout>
    );
  }
  return <RegistrationForm invitationCode={invitationCode} />;
}

function RegistrationForm({ invitationCode }) {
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
      navigate("/dashboard");
    } catch (err) {
      if (err.code?.startsWith("INVITATION_")) {
        navigate("/invitation", { replace: true, state: { error: err.message } });
        return;
      }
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
            Your invitation is valid. Create your personal FeelTok account.
          </p>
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
              placeholder="Your full name"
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
