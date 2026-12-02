import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader label="Loading your workspace..." />;
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}