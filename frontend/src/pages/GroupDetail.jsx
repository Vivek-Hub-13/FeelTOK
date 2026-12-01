import { Navigate, useParams } from "react-router-dom";

export default function GroupDetail() {
  const { id } = useParams();
  return <Navigate to={`/messages?group=${encodeURIComponent(id)}`} replace />;
}
