import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import TicketCard from "../components/TicketCard";

export default function MyTickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [channels, setChannels] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "", priority: "", channel: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/channels").then(({ data }) => setChannels(data.channels))
      .catch((err) => setError(err.response?.data?.message || "Could not load channel filters."));
  }, []);
  useEffect(() => {
    setLoading(true);
    api.get("/tickets", { params: Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) })
      .then(({ data }) => { setTickets(data.tickets); setError(""); })
      .catch((err) => setError(err.response?.data?.message || "Could not load tickets."))
      .finally(() => setLoading(false));
  }, [filters]);

  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">SUPPORT IN ONE PLACE</div><h1>Tickets</h1><p>Search and follow your support conversations.</p></div>{user?.role === "user" && <Link className="button button-primary" to="/tickets/new">＋ Create ticket</Link>}</div>
    <div className="filter-bar">
      <input className="search-input" placeholder="Search tickets..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
      <select value={filters.channel} onChange={(e) => setFilters({ ...filters, channel: e.target.value })}><option value="">All channels</option>{channels.map((channel) => <option key={channel._id} value={channel._id}>{channel.name}</option>)}</select>
      <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}><option value="">All statuses</option>{["Open", "In Progress", "Resolved", "Closed"].map((item) => <option key={item}>{item}</option>)}</select>
      <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}><option value="">All priorities</option>{["Low", "Medium", "High", "Urgent"].map((item) => <option key={item}>{item}</option>)}</select>
    </div>
    {error && <div className="alert alert-error">{error}</div>}
    {loading ? <Loader label="Loading tickets..." /> : tickets.length ? <div className="ticket-list">{tickets.map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}</div> : <div className="empty-state compact"><div className="empty-icon">⌕</div><h3>No matching tickets</h3><p>{user?.role === "user" ? "Try changing your filters or create a new support ticket." : "Try changing your filters."}</p></div>}
  </div>;
}