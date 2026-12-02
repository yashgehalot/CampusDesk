import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import StatusBadge from "../components/StatusBadge";
import ChatBox from "../components/ChatBox";

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const canManage = ["agent", "admin"].includes(user?.role);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setTicket(null);
    setError("");
    api.get(`/tickets/${id}`)
      .then(({ data }) => {
        if (!active) return;
        if (!data?.ticket || typeof data.ticket !== "object" || typeof data.ticket._id !== "string") {
          setError("The ticket details were not returned. Please go back and try again.");
          return;
        }
        setTicket(data.ticket);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Could not load this ticket.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    if (user?.role === "admin" && ticket?.channel?._id) {
      api.get("/channels").then(({ data }) => {
        const channel = data.channels.find((item) => item._id === ticket.channel._id);
        if (active) setAgents(channel?.agents || []);
      }).catch((err) => {
        if (active) setError(err.response?.data?.message || "Could not load channel agents.");
      });
    }
    return () => { active = false; };
  }, [ticket?.channel?._id, user?.role]);

  const update = async (changes) => {
    setError("");
    try {
      const { data } = await api.patch(`/tickets/${id}`, changes);
      setTicket(data.ticket);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update ticket.");
    }
  };

  const downloadAttachment = async () => {
    try {
      const { data } = await api.get(ticket.attachment.url.replace(/^\/api/, ""), { responseType: "blob" });
      const objectUrl = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = ticket.attachment.name;
      link.click();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err.response?.data?.message || "Could not download the attachment.");
    }
  };

  if (loading) return <Loader label="Loading conversation..." />;
  if (error && !ticket) return <div className="page-stack"><div className="alert alert-error">{error}</div><Link className="text-link" to="/tickets">← Back to tickets</Link></div>;
  if (!ticket) return <div className="page-stack"><div className="alert alert-error">Ticket details are unavailable. Please return to your tickets and try again.</div><Link className="text-link" to="/tickets">← Back to tickets</Link></div>;

  const priority = typeof ticket.priority === "string" && ticket.priority ? ticket.priority : "Medium";
  const customFields = Array.isArray(ticket.customFields) ? ticket.customFields : [];
  const channelFields = Array.isArray(ticket.channel?.extraFields) ? ticket.channel.extraFields : [];
  const ticketReference = String(ticket._id || id).slice(-6).toUpperCase();
  const createdDate = ticket.createdAt && !Number.isNaN(Date.parse(ticket.createdAt))
    ? new Date(ticket.createdAt).toLocaleDateString()
    : "—";

  return <div className="page-stack">
    <div className="back-link"><Link to={canManage ? "/queue" : "/tickets"}>← Back to tickets</Link></div>
    <section className="ticket-detail-head">
      <div className="ticket-detail-title">
        <div className="eyebrow">{ticket.channel?.name || "SUPPORT"} · #{ticketReference}</div>
        <h1>{ticket.title}</h1>
        {ticket.issueType && <div className="ticket-issue-type">{ticket.issueType}</div>}
        <p>{ticket.description}</p>
        {customFields.length > 0 && <dl className="ticket-custom-fields">{customFields.map((field) => <div key={field.key}><dt>{channelFields.find((item) => item.key === field.key)?.label || field.key}</dt><dd>{field.value}</dd></div>)}</dl>}
        {ticket.attachment?.url && <button className="attachment-link" onClick={downloadAttachment}>↧ {ticket.attachment.name}</button>}
      </div>
      <div className="ticket-detail-info">
        <StatusBadge status={ticket.status} />
        <div className="ticket-info-grid">
          <span>Priority</span><strong className={`priority priority-${priority.toLowerCase()}`}>{priority}</strong>
          <span>Created by</span><strong>{ticket.createdBy?.name || "Unknown"}</strong>
          <span>Assigned to</span><strong>{ticket.assignedTo?.name || "Unassigned"}</strong>
          <span>Created</span><strong>{createdDate}</strong>
        </div>
      </div>
    </section>
    {error && <div className="alert alert-error">{error}</div>}
    {canManage && <section className="ticket-controls"><div><strong>Ticket controls</strong><small>Keep the requester updated as work progresses.</small></div>{ticket.status === "Open" && <button className="button button-primary" onClick={() => update({ status: "In Progress" })}>Accept ticket</button>}<label>Status<select value={ticket.status || "Open"} onChange={(e) => update({ status: e.target.value })}>{["Open", "In Progress", "Resolved", "Closed"].map((item) => <option key={item}>{item}</option>)}</select></label><label>Priority<select value={priority} onChange={(e) => update({ priority: e.target.value })}>{["Low", "Medium", "High", "Urgent"].map((item) => <option key={item}>{item}</option>)}</select></label>{user?.role === "admin" && <label>Assign agent<select value={ticket.assignedTo?._id || ""} onChange={(e) => update({ assignedTo: e.target.value || null })}><option value="">Unassigned</option>{agents.map((agent) => <option key={agent._id} value={agent._id}>{agent.name}</option>)}</select></label>}</section>}
    <ChatBox ticketId={id} closed={ticket.status === "Closed"} />
  </div>;
}