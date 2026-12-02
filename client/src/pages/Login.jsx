import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const initialLoginType = new URLSearchParams(location.search).get("type") === "staff" ? "staff" : "student";
  const [loginType, setLoginType] = useState(initialLoginType);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form, loginType);
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout title="Welcome back" subtitle="Choose your account type to sign in to CampusDesk." pitch="Get campus help. Keep moving." description="Connect with the right team, follow every update, and get back to what matters.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="auth-role-toggle" role="group" aria-label="Sign in as">
        <button type="button" className={loginType === "student" ? "selected" : ""} aria-pressed={loginType === "student"} onClick={() => { setLoginType("student"); setError(""); }}>Student</button>
        <button type="button" className={loginType === "staff" ? "selected" : ""} aria-pressed={loginType === "staff"} onClick={() => { setLoginType("staff"); setError(""); }}>Admin / Staff</button>
      </div>
      <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@campus.edu" /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" /></label>
      <p className="auth-switch"><Link to="/forgot-password">Forgot your password?</Link></p>
      <button className="button button-primary button-full auth-submit" disabled={busy}>{busy ? "Signing in..." : `Sign in as ${loginType === "student" ? "Student" : "Admin / Staff"}`} <span>→</span></button>
      <p className="auth-switch">New to CampusDesk? <Link to="/register">Create a student account</Link></p>
      <p className="auth-switch">Need an Admin account? <Link to="/register?type=admin">Create one</Link></p>
    </form>
  </AuthLayout>;
}