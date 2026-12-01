import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { verifyInvitation } from "../services/authService";

export default function Invitation() {
  const [code, setCode] = useState("");
  const location = useLocation();
  const [error, setError] = useState(location.state?.error || "");
  const [isChecking, setIsChecking] = useState(false);
  const navigate = useNavigate();

  const verify = async (event) => {
    event.preventDefault();
    setError("");
    setIsChecking(true);
    try {
      const data = await verifyInvitation(code);
      navigate("/register", { state: { invitationCode: data.code } });
    } catch (err) {
      setError(err.message || "Could not verify your invitation. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <Link to="/login" className="text-xs font-semibold text-[#780000] underline">Back to Login</Link>
        <div>
          <h1 className="text-2xl font-extrabold text-[#780000]">Register using Invitation Code</h1>
          <p className="text-sm text-[#780000]/80 mt-2">Enter the code shared by an existing member. Codes expire 30 minutes after generation and can be used once.</p>
        </div>
        {error && <p role="alert" className="p-3 bg-[#F0D5B2] rounded-[10px] text-sm text-[#780000]">{error}</p>}
        <form onSubmit={verify} className="space-y-4">
          <label htmlFor="invitation-code" className="block text-xs font-bold text-[#780000]">Invitation code</label>
          <input id="invitation-code" required maxLength={128} autoComplete="off" autoCapitalize="characters"
            value={code} onChange={(event) => setCode(event.target.value)} disabled={isChecking}
            placeholder="Enter your invitation code"
            className="w-full h-[48px] px-3 bg-[#FBF2E1] border border-[#780000]/30 text-[#780000] rounded-[10px] font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#780000]" />
          <button type="submit" disabled={isChecking || !code.trim()}
            className="w-full h-[48px] bg-[#780000] text-[#FBF2E1] font-semibold text-sm rounded-[10px] flex items-center justify-center gap-2 disabled:opacity-50">
            {isChecking ? "Verifying..." : "Verify invitation"}<ArrowRight size={16} />
          </button>
        </form>
        <p className="text-xs text-[#780000]/70">No code? Ask an existing member for an invitation.</p>
      </div>
    </AuthLayout>
  );
}
