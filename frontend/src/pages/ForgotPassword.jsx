import { useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, ArrowRight } from "lucide-react";
import AuthLayout from "../components/AuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Generic safe feedback policy
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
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
            <KeyRound size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#780000] tracking-tight">
              Let's get you back.
            </h1>
            <p className="text-sm text-[#780000] opacity-80 mt-0.5">
              Enter the email associated with your account.
            </p>
          </div>
        </div>

        {submitted ? (
          <div className="p-4 bg-[#F0D5B2] rounded-[14px] border border-[#780000]/15 space-y-3">
            <p className="text-xs text-[#780000] leading-relaxed font-medium">
              If an account exists for <span className="font-bold">{email}</span>, we'll send password reset instructions to your inbox.
            </p>
            <Link
              to="/login"
              className="inline-block text-xs font-bold text-[#780000] underline"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#780000] mb-1.5">
                Registered email address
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

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Sending..." : "Send reset link"}
              <ArrowRight size={16} />
            </button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
