const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Ticket = require("../models/Ticket");
const { canAccessTicket } = require("../controllers/ticketController");

function registerChatHandlers(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) return next(new Error("User no longer exists"));
      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid authentication token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user._id}`);
    socket.on("ticket:join", async (ticketId, callback) => {
      try {
        if (typeof ticketId !== "string") throw new Error("Invalid ticket");
        const ticket = await Ticket.findById(ticketId);
        if (!ticket || !(await canAccessTicket(socket.user, ticket))) {
          throw new Error("You cannot access this ticket");
        }
        socket.join(`ticket:${ticketId}`);
        if (typeof callback === "function") callback({ ok: true });
      } catch (err) {
        if (typeof callback === "function") callback({ ok: false, message: err.message });
      }
    });
  });
}

module.exports = { registerChatHandlers };