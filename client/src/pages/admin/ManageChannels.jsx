import { useEffect, useState } from "react";
import api from "../../api/axios";
import Loader from "../../components/Loader";

const emptyForm = { name: "", description: "", agents: [] };

export default function ManageChannels() {
  const [channels, setChannels] = useState([]);
  const [agents, setAgents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const [channelResponse, userResponse] = await Promise.all([api.get("/channels"), api.get("/users")]);
    setChannels(channelResponse.data.channels);
    setAgents(userResponse.data.users.filter((user) => user.role === "agent"));
  };
  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || "Could not load channel settings."))
      .finally(() => setLoading(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editing) await api.put(`/channels/${editing}`, form);
      else await api.post("/channels", form);
      await load();
      setForm(emptyForm);
      setEditing(null);
      setNotice(editing ? "Channel updated." : "Channel created.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save channel.");
    } finally {
      setBusy(false);
    }
  };
  const edit = (channel) => {
    setEditing(channel._id);
    setForm({ name: channel.name, description: channel.description || "", agents: channel.agents.map((agent) => agent._id) });
    setNotice("");
  };
  const remove = async (channel) => {
    if (!window.confirm(`Delete the ${channel.name} channel?`)) return;
    setError("");
    try {
      await api.delete(`/channels/${channel._id}`);
      setChannels((current) => current.filter((item) => item._id !== channel._id));
      setNotice("Channel deleted.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete channel.");
    }
  };

  if (loading) return <Loader label="Loading channel settings..." />;
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>Manage channels</h1><p>Create support teams and assign agents to them.</p></div><span className="count-pill">{channels.length} channels</span></div>
    {error && <div className="alert alert-error">{error}</div>}{notice && <div className="alert alert-success">{notice}</div>}
    <div className="admin-layout"><form className="form-card admin-form" onSubmit={submit}><h2>{editing ? "Edit channel" : "Add a channel"}</h2><label>Channel name<input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Billing" /></label><label>Description<textarea rows={4} maxLength={500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What can this team help with?" /></label><label>Assigned agents<select multiple value={form.agents} onChange={(e) => setForm({ ...form, agents: Array.from(e.target.selectedOptions, (option) => option.value) })}>{agents.map((agent) => <option key={agent._id} value={agent._id}>{agent.name} · {agent.email}</option>)}</select><small className="field-hint">Hold Ctrl (Windows) or Command (Mac) to select multiple.</small></label><div className="form-actions">{editing && <button type="button" className="button button-ghost" onClick={() => { setEditing(null); setForm(emptyForm); }}>Cancel</button>}<button className="button button-primary" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Create channel"}</button></div></form>
      <section className="admin-list"><h2>Existing channels</h2>{channels.length ? channels.map((channel) => <article className="admin-row" key={channel._id}><div className="channel-mark channel-mark-0">{channel.name.slice(0, 1).toUpperCase()}</div><div className="admin-row-content"><strong>{channel.name}</strong><small>{channel.agents.length} agent{channel.agents.length === 1 ? "" : "s"} · {channel.description || "No description"}</small></div><button className="icon-button" onClick={() => edit(channel)} aria-label={`Edit ${channel.name}`}>✎</button><button className="icon-button danger-icon" onClick={() => remove(channel)} aria-label={`Delete ${channel.name}`}>×</button></article>) : <p className="muted">No channels created yet.</p>}</section></div>
  </div>;
}