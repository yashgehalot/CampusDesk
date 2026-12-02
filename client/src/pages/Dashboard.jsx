import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import TicketCard from "../components/TicketCard";

export default function Dashboard() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/tickets"),
      user.role === "admin" ? api.get("/stats") : Promise.resolve({ data: null }),
    ]).then(([ticketResponse, statsResponse]) => {
      setTickets(ticketResponse.data.tickets);
      setStats(statsResponse.data);
    }).catch((err) => setError(err.response?.data?.message || "Could not load your dashboard."))
      .finally(() => setLoading(false));
  }, [user.role]);

  if (loading) return <Loader label="Loading your dashboard..." />;
  const openCount = tickets.filter((ticket) => !["Resolved", "Closed"].includes(ticket.status)).length;
  const recent = tickets.slice(0, 4);
  const canCreateTicket = user.role === "user";

  return <div className="page-stack">
    <div className="welcome-banner"><div><div className="eyebrow">YOUR SUPPORT SPACE</div><h1>Good to see you, {user.name.split(" ")[0]} <span className="wave">✦</span></h1><p>Everything you need to keep conversations moving.</p></div>{canCreateTicket && <Link className="button button-light" to="/tickets/new">＋ New ticket</Link>}</div>
    {error && <div className="alert alert-error">{error}</div>}
    <div className="stats-grid">
      <StatCard label={user.role === "user" ? "My tickets" : "Tickets in view"} value={stats?.total ?? tickets.length} icon="▧" tone="blue" />
      <StatCard label="Needs attention" value={stats ? stats.statuses.find((item) => item.status === "Open")?.count || 0 : openCount} icon="◷" tone="amber" />
      <StatCard label="In progress" value={stats ? stats.statuses.find((item) => item.status === "In Progress")?.count || 0 : tickets.filter((t) => t.status === "In Progress").length} icon="↗" tone="violet" />
      <StatCard label="Resolved" value={stats ? (stats.statuses.find((item) => item.status === "Resolved")?.count || 0) + (stats.statuses.find((item) => item.status === "Closed")?.count || 0) : tickets.filter((t) => ["Resolved", "Closed"].includes(t.status)).length} icon="✓" tone="green" />
    </div>
    <section className="section-block"><div className="section-heading"><div><h2>Recent tickets</h2><p className="muted">Your latest support conversations</p></div><Link className="text-link" to="/tickets">View all tickets <span>→</span></Link></div>
      {recent.length ? <div className="ticket-list">{recent.map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}</div> : <EmptyState canCreateTicket={canCreateTicket} />}
    </section>
    <section className="quick-help"><div className="quick-help-icon">✦</div><div><h3>Not sure where to start?</h3><p>Choose the channel that best matches your question and we'll route it to the right team.</p></div><Link className="button button-outline" to="/channels">Explore channels <span>→</span></Link></section>
  </div>;
}

function StatCard({ label, value, icon, tone }) {
  return <div className="stat-card"><div className={`stat-icon icon-${tone}`}>{icon}</div><div><div className="stat-value">{value}</div><div className="stat-label">{label}</div></div></div>;
}

function EmptyState({ canCreateTicket }) {
  return <div className="empty-state"><div className="empty-icon">▧</div><h3>No tickets yet</h3><p>{canCreateTicket ? "When you need help, start a conversation with our support team." : "Tickets assigned to your channels will appear here."}</p>{canCreateTicket && <Link className="button button-primary" to="/tickets/new">Create your first ticket</Link>}</div>;
}