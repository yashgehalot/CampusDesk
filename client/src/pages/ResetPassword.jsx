import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import AuthLayout from "../components/AuthLayout";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [form, setForm] = useState({ newPassword: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setBusy(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword: form.newPassword });
      setComplete(true);
      setForm({ newPassword: "", confirmPassword: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset your password. Request a new link and try again.");
    } finally {
      setBusy(false);
    }
  };

  return <AuthLayout
    title={complete ? "Password updated" : "Choose a new password"}
    subtitle={complete ? "Your password has been reset. You can now sign in." : "Choose a new password with at least 6 characters."}
    pitch="Get back to what matters."
    description="Secure your account with a new password."
  >
    {complete ? <p className="auth-switch"><Link to="/login">Go to sign in</Link></p> : token ? <form className="auth-form" onSubmit={submit}>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <label>New password<input type="password" autoComplete="new-password" minLength={6} required value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={6} required value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} /></label>
      <button className="button button-primary button-full auth-submit" disabled={busy}>{busy ? "Updating..." : "Reset password"} <span>→</span></button>
    </form> : <div className="auth-form">
      <div className="alert alert-error" role="alert">This reset link is invalid. Request a new one.</div>
      <p className="auth-switch"><Link to="/forgot-password">Request another reset link</Link></p>
    </div>}
  </AuthLayout>;
}
