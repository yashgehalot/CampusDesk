import { useEffect, useState } from "react";
import api from "../../api/axios";
import Loader from "../../components/Loader";

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    api.get("/users").then(({ data }) => setUsers(data.users))
      .catch((err) => setError(err.response?.data?.message || "Could not load users."))
      .finally(() => setLoading(false));
  }, []);
  const changeRole = async (user, role) => {
    setError(""); setNotice("");
    try {
      const { data } = await api.patch(`/users/${user._id}/role`, { role });
      setUsers((current) => current.map((item) => item._id === user._id ? { ...item, role: data.user.role } : item));
      setNotice(`${user.name}'s role was updated.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update user role.");
    }
  };
  if (loading) return <Loader label="Loading users..." />;
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>Manage users</h1><p>Assign access levels to the people in your workspace.</p></div><span className="count-pill">{users.length} members</span></div>{error && <div className="alert alert-error">{error}</div>}{notice && <div className="alert alert-success">{notice}</div>}
    <section className="table-card"><div className="table-heading"><div><h2>Workspace members</h2><p>Agents can only access tickets in their assigned channels.</p></div></div><div className="table-scroll"><table><thead><tr><th>Member</th><th>Email</th><th>Joined</th><th>Role</th></tr></thead><tbody>{users.map((user) => <tr key={user._id}><td><div className="member-cell"><div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div><strong>{user.name}</strong></div></td><td>{user.email}</td><td>{new Date(user.createdAt).toLocaleDateString()}</td><td><select className="role-select" value={user.role} onChange={(e) => changeRole(user, e.target.value)}><option value="user">User</option><option value="agent">Agent</option><option value="admin">Admin</option></select></td></tr>)}</tbody></table></div></section>
  </div>;
}