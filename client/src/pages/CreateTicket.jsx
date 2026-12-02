import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import Loader from "../components/Loader";

export default function CreateTicket() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ title: "", description: "", channel: searchParams.get("channel") || "", issueType: "", priority: "Medium", attachment: null, customFields: {} });
  const selectedChannel = channels.find((channel) => channel._id === form.channel);
  useEffect(() => {
    api.get("/channels").then(({ data }) => setChannels(data.channels))
      .catch((err) => setError(err.response?.data?.message || "Could not load channels."))
      .finally(() => setLoading(false));
  }, []);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("title", form.title);
    body.append("description", form.description);
    body.append("channel", form.channel);
    body.append("issueType", form.issueType);
    body.append("priority", form.priority);
    body.append("customFields", JSON.stringify(form.customFields));
    if (form.attachment) body.append("attachment", form.attachment);
    try {
      const { data } = await api.post("/tickets", body);
      navigate(`/tickets/${data.ticket._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not create ticket. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (loading) return <Loader label="Preparing ticket form..." />;
  return <div className="page-stack narrow-page">
    <div className="back-link"><Link to="/tickets">← Back to tickets</Link></div>
    <div className="page-heading"><div><div className="eyebrow">WE'RE HERE TO HELP</div><h1>Create a ticket</h1><p>Tell us what's going on and we'll get back to you.</p></div></div>
    {error && <div className="alert alert-error">{error}</div>}
    <form className="form-card" onSubmit={submit}>
      <label>Subject<input required maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="A short summary of your issue" /></label>
      <label>Support channel<select required value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value, customFields: {} })}><option value="">Choose a channel</option>{channels.map((channel) => <option key={channel._id} value={channel._id}>{channel.name}</option>)}</select></label>
      {selectedChannel?.issueTypes?.length > 0 && <label>Issue type<select value={form.issueType} onChange={(e) => setForm({ ...form, issueType: e.target.value })}><option value="">Choose the closest match (optional)</option>{selectedChannel.issueTypes.map((issue) => <option key={issue} value={issue}>{issue}</option>)}</select></label>}
      {selectedChannel?.extraFields?.length > 0 && <div className="custom-fields">
        <div><h2>Channel details</h2><p>These details help route your request to the right team.</p></div>
        {selectedChannel.extraFields.map((field) => <label key={field.key}>{field.label}{field.required && <span className="required-mark"> *</span>}<input type={field.type === "number" ? "number" : "text"} min={field.type === "number" ? "0" : undefined} step={field.type === "number" ? "0.01" : undefined} required={field.required} value={form.customFields[field.key] || ""} onChange={(e) => setForm({ ...form, customFields: { ...form.customFields, [field.key]: e.target.value } })} placeholder={`Enter ${field.label.toLowerCase()}`} /></label>)}
      </div>}
      <label>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>{["Low", "Medium", "High", "Urgent"].map((item) => <option key={item}>{item}</option>)}</select><small className="field-hint">Choose urgent only if you are unable to continue using the service.</small></label>
      <label>Description<textarea required minLength={4} maxLength={10000} rows={6} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Share any details that will help us understand the issue..." /></label>
      <label>Attachment <span className="optional">(optional, max 10 MB)</span><input type="file" accept=".jpg,.jpeg,.png,.gif,.pdf,.txt,.zip,.docx" onChange={(e) => setForm({ ...form, attachment: e.target.files?.[0] || null })} /><small className="field-hint">Supported: images, PDF, text, ZIP, and DOCX.</small></label>
      <div className="form-actions"><Link className="button button-ghost" to="/tickets">Cancel</Link><button className="button button-primary" disabled={busy || !channels.length}>{busy ? "Creating..." : "Submit ticket"} <span>→</span></button></div>
    </form>
  </div>;
}