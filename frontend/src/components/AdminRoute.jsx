import ProtectedRoute from "./ProtectedRoute";

// Wrap future administrator pages in this route guard.
// Backend endpoints must also use requireAuth followed by requireAdmin.
export default function AdminRoute() {
    return <ProtectedRoute requiredRole="admin" />;
}
