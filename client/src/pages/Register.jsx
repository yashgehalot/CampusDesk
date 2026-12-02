import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [accountType, setAccountType] = useState(searchParams.get("type") === "admin" ? "admin" : "student");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register(form, accountType);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const isAdmin = accountType === "admin";
  return <AuthLayout title={isAdmin ? "Create an Admin account" : "Create a student account"} subtitle={isAdmin ? "Create the first Admin account for this workspace." : "Sign up as a student to raise and track support tickets."} pitch="A better campus day starts with the right answer." description="Tell us what you need and we’ll connect you with the people who can help.">
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="auth-role-toggle" role="group" aria-label="Account type">
        <button type="button" className={!isAdmin ? "selected" : ""} aria-pressed={!isAdmin} onClick={() => { setAccountType("student"); setError(""); }}>Student</button>
        <button type="button" className={isAdmin ? "selected" : ""} aria-pressed={isAdmin} onClick={() => { setAccountType("admin"); setError(""); }}>Admin</button>
      </div>
      <label>Your name<input autoComplete="name" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Alex Morgan" /></label>
      <label>Email address<input type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@campus.edu" /></label>
      <label>Password<input type="password" autoComplete="new-password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" /></label>
      <button className="button button-primary button-full auth-submit" disabled={busy}>{busy ? "Creating account..." : isAdmin ? "Create Admin account" : "Create student account"} <span>→</span></button>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      <p className="auth-switch">{isAdmin ? "Support staff?" : "Admin or Staff?"} <Link to="/login?type=staff">Sign in here</Link></p>
    </form>
  </AuthLayout>;
}