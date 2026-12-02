import { useEffect, useState } from "react";
import api from "../api/axios";
import Loader from "../components/Loader";
import TicketCard from "../components/TicketCard";

export default function AgentQueue() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/tickets", { params: { status: "Open" } })
      .then(({ data }) => setTickets(data.tickets))
      .catch((err) => setError(err.response?.data?.message || "Could not load the queue."))
      .finally(() => setLoading(false));
  }, []);
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">TEAM WORKSPACE</div><h1>Agent queue</h1><p>Open tickets from channels you support.</p></div><span className="count-pill">{tickets.length} open</span></div>{error && <div className="alert alert-error">{error}</div>}{loading ? <Loader label="Loading queue..." /> : tickets.length ? <div className="ticket-list">{tickets.map((ticket) => <TicketCard key={ticket._id} ticket={ticket} />)}</div> : <div className="empty-state compact"><div className="empty-icon">✓</div><h3>You're all caught up</h3><p>New open tickets in your channels will show up here.</p></div>}</div>;
}