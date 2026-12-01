import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import FeatureUnavailable from "../components/FeatureUnavailable";

export default function ForgotPassword() {
  return (
    <AuthLayout>
      <div className="space-y-6">
        <Link to="/login" className="text-xs font-semibold text-[#780000] underline">Back to Login</Link>
        <FeatureUnavailable title="Forgot password">Password recovery is not available yet.</FeatureUnavailable>
      </div>
    </AuthLayout>
  );
}
