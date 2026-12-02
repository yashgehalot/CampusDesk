import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import AuthLayout from "../components/AuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setNotice(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Could not request a password reset. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout
    title="Reset your password"
    subtitle="Enter the email address on your account and we’ll send a reset link."
    pitch="Get back to what matters."
    description="We’ll send a secure link to the email address associated with your account."
  >
    <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@campus.edu" /></label>
      <button className="button button-primary button-full auth-submit" disabled={busy}>{busy ? "Sending..." : "Send reset link"} <span>→</span></button>
      <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
    </form>
  </AuthLayout>;
}
