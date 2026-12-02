import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import MyTickets from "./pages/MyTickets";
import CreateTicket from "./pages/CreateTicket";
import TicketDetail from "./pages/TicketDetail";
import AgentQueue from "./pages/AgentQueue";
import Channels from "./pages/Channels";
import ManageChannels from "./pages/admin/ManageChannels";
import ManageUsers from "./pages/admin/ManageUsers";
import Analytics from "./pages/admin/Analytics";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import Logout from "./pages/Logout";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function Workspace() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="workspace">
        <Navbar />
        <main className="page-content"><Routes>
          <Route index element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="tickets" element={<MyTickets />} />
          <Route element={<RoleRoute roles={["user"]} />}>
            <Route path="tickets/new" element={<CreateTicket />} />
          </Route>
          <Route path="tickets/:id" element={<TicketDetail />} />
          <Route element={<RoleRoute roles={["agent", "admin"]} />}>
            <Route path="queue" element={<AgentQueue />} />
          </Route>
          <Route path="channels" element={<Channels />} />
          <Route element={<RoleRoute roles={["admin"]} />}>
            <Route path="admin/channels" element={<ManageChannels />} />
            <Route path="admin/users" element={<ManageUsers />} />
            <Route path="admin/analytics" element={<Analytics />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes></main>
      </div>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
    <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
    <Route path="/forgot-password" element={<ForgotPassword />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/logout" element={<Logout />} />
    <Route element={<ProtectedRoute />}>
      <Route path="/*" element={<Workspace />} />
    </Route>
  </Routes>;
}