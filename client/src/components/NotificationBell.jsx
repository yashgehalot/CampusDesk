import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../api/axios";

const socketUrl = import.meta.env.VITE_SOCKET_URL || (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/notifications")
      .then(({ data }) => {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      })
      .catch((err) => setError(err.response?.data?.message || "Notifications are unavailable."));

    const socket = io(socketUrl, { auth: { token: localStorage.getItem("channel-support-token") } });
    socket.on("notification:new", (notification) => {
      setNotifications((current) => [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 50));
      setUnreadCount((count) => count + 1);
    });
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const markAllRead = async () => {
    setError("");
    try {
      await api.patch("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update notifications.");
    }
  };

  const openNotification = async (notification) => {
    setOpen(false);
    if (!notification.readAt) {
      try {
        await api.patch(`/notifications/${notification._id}/read`);
        setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item));
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch (err) {
        setError(err.response?.data?.message || "Could not mark notification as read.");
        setOpen(true);
        return;
      }
    }
    if (notification.ticket?._id) navigate(`/tickets/${notification.ticket._id}`);
  };

  return <div className="notification-wrap" ref={containerRef}>
    <button className={`notification-trigger ${open ? "notification-trigger-open" : ""}`} onClick={() => setOpen((value) => !value)} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} aria-expanded={open}>
      <span>♧</span>{unreadCount > 0 && <i>{unreadCount > 9 ? "9+" : unreadCount}</i>}
    </button>
    {open && <section className="notification-panel">
      <div className="notification-panel-head"><div><strong>Notifications</strong><small>{unreadCount ? `${unreadCount} unread` : "You're all caught up"}</small></div>{unreadCount > 0 && <button onClick={markAllRead}>Mark all read</button>}</div>
      {error && <div className="notification-error">{error}</div>}
      <div className="notification-list">{notifications.length ? notifications.map((notification) => <button key={notification._id} className={`notification-item ${notification.readAt ? "" : "notification-unread"}`} onClick={() => openNotification(notification)}><span className="notification-dot" /><span className="notification-copy"><strong>{notification.sender?.name || "Someone"} replied</strong><span>{notification.ticket?.title || "Ticket conversation"} · {notification.text}</span><small>{new Date(notification.createdAt).toLocaleString()}</small></span></button>) : <div className="notification-empty">Ticket replies and updates will show up here.</div>}</div>
    </section>}
  </div>;
}
