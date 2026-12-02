import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";

export default function Channels() {
  const { user } = useAuth();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/channels").then(({ data }) => setChannels(data.channels))
      .catch((err) => setError(err.response?.data?.message || "Could not load channels."))
      .finally(() => setLoading(false));
  }, []);
  return <div className="page-stack">
    <div className="page-heading"><div><div className="eyebrow">FIND THE RIGHT TEAM</div><h1>Support channels</h1><p>Choose a channel and we'll connect you with the right people.</p></div></div>
    {error && <div className="alert alert-error">{error}</div>}
    {loading ? <Loader label="Loading channels..." /> : channels.length ? <div className="channel-grid">{channels.map((channel, index) => <article className="channel-card" key={channel._id}>
      <div className={`channel-mark channel-mark-${index % 4}`}>{channel.name.slice(0, 1).toUpperCase()}</div>
      <h2>{channel.name}</h2>
      <p>{channel.description || "Our team is ready to help with your questions."}</p>
      {channel.issueTypes?.length > 0 && <div className="channel-details"><strong>Common issues</strong><ul>{channel.issueTypes.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
      {channel.raisedBy?.length > 0 && <div className="channel-detail-line"><strong>For:</strong> {channel.raisedBy.join(", ")}</div>}
      {channel.handledBy?.length > 0 && <div className="channel-detail-line"><strong>Handled by:</strong> {channel.handledBy.join(", ")}</div>}
      {channel.extraFields?.length > 0 && <div className="channel-detail-line"><strong>Details requested:</strong> {channel.extraFields.map((field) => field.label).join(", ")}</div>}
      <div className="channel-card-bottom"><span>{channel.agents?.length || 0} support {(channel.agents?.length || 0) === 1 ? "agent" : "agents"}</span>{user?.role === "user" && <Link to={`/tickets/new?channel=${channel._id}`} aria-label={`Contact ${channel.name}`}>Start a conversation <b>→</b></Link>}</div>
    </article>)}</div> : <div className="empty-state compact"><h3>No channels available</h3><p>There are no support channels yet. Please check back soon.</p></div>}
  </div>;
}