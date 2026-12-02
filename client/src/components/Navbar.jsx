import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const { user, sessionError } = useAuth();
  return (
    <header className="topbar">
      <div className="mobile-brand"><span className="brand-symbol">C</span>CampusDesk</div>
      <div className="topbar-spacer" />
      {sessionError && <span className="session-warning" role="status">{sessionError}</span>}
      <NotificationBell />
      <div className="user-chip">
        <div className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</div>
        <div><strong>{user?.name}</strong><small>{user?.role}</small></div>
      </div>
    </header>
  );
}