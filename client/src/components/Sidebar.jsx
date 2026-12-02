import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const signOut = () => navigate("/logout");
  return (
    <aside className="sidebar">
      <div className="brand"><span className="brand-symbol">C</span>CampusDesk</div>
      <div className="nav-section">WORKSPACE</div>
      <nav className="nav-links">
        <NavLink to="/" end><span>◫</span> Overview</NavLink>
        {(user?.role === "agent" || user?.role === "admin") && <NavLink to="/queue"><span>▤</span> Agent queue</NavLink>}
        <NavLink to="/tickets"><span>▧</span> {user?.role === "user" ? "My tickets" : "All tickets"}</NavLink>
        {user?.role === "user" && <NavLink to="/tickets/new"><span>＋</span> New ticket</NavLink>}
        <NavLink to="/channels"><span>◉</span> Channels</NavLink>
        <NavLink to="/profile"><span>♙</span> Profile</NavLink>
      </nav>
      {user?.role === "admin" && <>
        <div className="nav-section admin-label">ADMINISTRATION</div>
        <nav className="nav-links">
          <NavLink to="/admin/channels"><span>◇</span> Manage channels</NavLink>
          <NavLink to="/admin/users"><span>♙</span> Manage users</NavLink>
          <NavLink to="/admin/analytics"><span>▥</span> Analytics</NavLink>
        </nav>
      </>}
      <div className="sidebar-bottom">
        {user?.role === "user" && <div className="help-card"><span className="help-icon">?</span><strong>Need a hand?</strong><small>Create a ticket and our team will be in touch.</small></div>}
        <button className="logout-button" onClick={signOut}><span>↪</span> Sign out</button>
      </div>
    </aside>
  );
}