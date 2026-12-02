import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const socketUrl = import.meta.env.VITE_SOCKET_URL || (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export default function ChatBox({ ticketId, closed }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const bottomRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    let active = true;
    api.get(`/messages/${ticketId}`)
      .then(({ data }) => {
        if (!active) return;
        if (!Array.isArray(data?.messages)) {
          setError("Replies were returned in an invalid format.");
          return;
        }
        setMessages(data.messages);
      })
      .catch((err) => { if (active) setError(err.response?.data?.message || "Could not load replies."); });

    const socket = io(socketUrl, { auth: { token: localStorage.getItem("channel-support-token") } });
    socketRef.current = socket;
    socket.on("connect", () => {
      setConnected(true);
      socket.emit("ticket:join", ticketId, (result) => {
        if (!result?.ok && active) setError(result?.message || "Could not join live chat.");
      });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("message:new", (message) => {
      if (String(message.ticket) !== String(ticketId)) return;
      setMessages((current) => current.some((item) => item._id === message._id) ? current : [...current, message]);
    });
    return () => {
      active = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [ticketId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (event) => {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/messages/${ticketId}`, { text });
      setMessages((current) => current.some((item) => item._id === data.message._id) ? current : [...current, data.message]);
      setText("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send your reply.");
    } finally {
      setBusy(false);
    }
  };

  return <section className="chat-panel"><div className="chat-heading"><div><h2>Conversation</h2><p>Replies are shared with everyone on this ticket.</p></div><span className={`connection-state ${connected ? "is-connected" : ""}`}><i />{connected ? "Live" : "Connecting"}</span></div>
    <div className="message-list">{messages.length ? messages.map((message) => <article key={message._id} className={`message ${String(message.sender?._id || message.sender) === String(user.id) ? "message-own" : ""}`}><div className="message-avatar">{message.sender?.name?.slice(0, 1).toUpperCase() || "?"}</div><div className="message-body"><div className="message-meta"><strong>{message.sender?.name || "Support"}</strong><span>{new Date(message.createdAt).toLocaleString()}</span></div><p>{message.text}</p></div></article>) : <div className="chat-empty">No replies yet. Start the conversation below.</div>}<div ref={bottomRef} /></div>
    {error && <div className="chat-error">{error}</div>}
    {closed ? <div className="closed-notice">This ticket is closed. Replies are disabled.</div> : <form className="chat-compose" onSubmit={send}><textarea value={text} maxLength={5000} rows={2} onChange={(e) => setText(e.target.value)} placeholder="Write a reply..." aria-label="Write a reply" /><button className="button button-primary" disabled={busy || !text.trim()}>{busy ? "Sending..." : "Send reply"} <span>↑</span></button></form>}
  </section>;
}