const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

if (!process.env.MONGO_URI) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGO_URI must be configured before starting in production");
  }
  process.env.MONGO_URI = "mongodb://127.0.0.1:27017/channel_support";
  console.warn("MONGO_URI is not set; using the local development database.");
}

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be configured before starting in production");
  }
  process.env.JWT_SECRET = "local-development-only-secret-change-before-deployment";
  console.warn("JWT_SECRET is not set; using a local development secret.");
}

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const { registerChatHandlers } = require("./sockets/chatSocket");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const server = http.createServer(app);
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());
const io = new Server(server, {
  cors: { origin: allowedOrigins, credentials: true },
});

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.set("io", io);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/channels", require("./routes/channelRoutes"));
app.use("/api/tickets", require("./routes/ticketRoutes"));
app.use("/api/messages", require("./routes/messageRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/stats", require("./routes/statsRoutes"));
registerChatHandlers(io);

// 404 + error handlers
app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
