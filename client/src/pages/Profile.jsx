import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [currentPasswordIncorrect, setCurrentPasswordIncorrect] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setCurrentPasswordIncorrect(false);
    if (form.newPassword !== form.confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.patch("/auth/password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setNotice(data.message);
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      const message = err.response?.data?.message || "Could not update your password. Please try again.";
      setError(message);
      setCurrentPasswordIncorrect(message === "Current password is incorrect");
    } finally {
      setBusy(false);
    }
  };

  return <div className="page-stack narrow-page">
    <div className="page-heading"><div><div className="eyebrow">ACCOUNT</div><h1>Your profile</h1><p>Manage your account details and password.</p></div></div>
    <section className="form-card">
      <h2>Profile information</h2>
      <label>Name<input value={user?.name || ""} readOnly /></label>
      <label>Email address<input value={user?.email || ""} readOnly /></label>
      <label>Role<input value={user?.role || ""} readOnly /></label>
    </section>
    <form className="form-card" onSubmit={submit}>
      <h2>Change password</h2>
      <p className="muted">Enter your current password and choose a new password with at least 6 characters.</p>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {currentPasswordIncorrect && <p className="auth-switch">Forgot your password? <Link to="/forgot-password">Reset it using your email</Link></p>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <label>Current password<input type="password" autoComplete="current-password" required value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} /></label>
      <label>New password<input type="password" autoComplete="new-password" minLength={6} required value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} /></label>
      <label>Confirm new password<input type="password" autoComplete="new-password" minLength={6} required value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} /></label>
      <div className="form-actions"><button className="button button-primary" disabled={busy}>{busy ? "Updating..." : "Update password"}</button></div>
    </form>
  </div>;
}
