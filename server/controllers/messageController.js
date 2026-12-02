const Message = require("../models/Message");
const Channel = require("../models/Channel");
const Notification = require("../models/Notification");
const Ticket = require("../models/Ticket");
const { canAccessTicket } = require("./ticketController");

exports.listMessages = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (!(await canAccessTicket(req.user, ticket))) {
      return res.status(403).json({ message: "You cannot access this ticket" });
    }
    const messages = await Message.find({ ticket: ticket._id })
      .populate("sender", "name role")
      .sort({ createdAt: 1 })
      .limit(500);
    res.json({ messages });
  } catch (err) {
    next(err);
  }
};

exports.createMessage = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.ticketId);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (!(await canAccessTicket(req.user, ticket))) {
      return res.status(403).json({ message: "You cannot access this ticket" });
    }
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ message: "Message text is required" });
    if (ticket.status === "Closed") return res.status(409).json({ message: "Closed tickets cannot receive replies" });
    const message = await Message.create({ ticket: ticket._id, sender: req.user._id, text });
    ticket.updatedAt = new Date();
    await ticket.save();
    const populated = await message.populate("sender", "name role");
    req.app.get("io").to(`ticket:${ticket._id}`).emit("message:new", populated);
    const channel = await Channel.findById(ticket.channel).select("agents");
    const recipients = new Set([String(ticket.createdBy)]);
    if (ticket.assignedTo) recipients.add(String(ticket.assignedTo));
    else if (req.user.role === "user") {
      for (const agentId of channel?.agents || []) recipients.add(String(agentId));
    }
    recipients.delete(String(req.user._id));
    if (recipients.size) {
      const notifications = await Notification.insertMany(
        Array.from(recipients, (recipient) => ({
          recipient,
          sender: req.user._id,
          ticket: ticket._id,
          text: text.slice(0, 180),
        }))
      );
      await Promise.all(notifications.map(async (notification) => {
        await notification.populate("sender", "name");
        await notification.populate("ticket", "title");
        req.app.get("io").to(`user:${notification.recipient}`).emit("notification:new", notification);
      }));
    }
    res.status(201).json({ message: populated });
  } catch (err) {
    next(err);
  }
};