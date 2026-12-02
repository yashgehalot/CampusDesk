import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge";

export default function TicketCard({ ticket }) {
  return (
    <Link className="ticket-card" to={`/tickets/${ticket._id}`}>
      <div className="ticket-card-main">
        <div className="ticket-title-row"><h3>{ticket.title}</h3><span className={`priority priority-${ticket.priority?.toLowerCase()}`}>{ticket.priority}</span></div>
        <p>{ticket.description}</p>
        <div className="ticket-meta">
          <span>{ticket.channel?.name || "Channel"}</span>
          {ticket.issueType && <span>{ticket.issueType}</span>}
          <span>#{ticket._id.slice(-6).toUpperCase()}</span>
          {ticket.createdBy?.name && <span>by {ticket.createdBy.name}</span>}
        </div>
      </div>
      <div className="ticket-card-side"><StatusBadge status={ticket.status} /><small>{new Date(ticket.updatedAt).toLocaleDateString()}</small></div>
    </Link>
  );
}