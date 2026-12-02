import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Logout() {
  const { logout, loading } = useAuth();

  useEffect(() => {
    if (!loading) logout();
  }, [loading, logout]);

  return <AuthLayout
    title="You’re signed out"
    subtitle="Your session has ended. Sign in again whenever you need support."
    pitch="Thanks for checking in."
    description="Your campus support desk is ready when you need us."
  >
      <Link className="button button-primary button-full" to="/login">Go to login</Link>
  </AuthLayout>;
}
