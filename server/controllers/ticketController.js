const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Channel = require("../models/Channel");
const Ticket = require("../models/Ticket");
const User = require("../models/User");

const populateTicket = (query) =>
  query
    .populate("channel", "name extraFields")
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email");

exports.listTickets = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "user") filter.createdBy = req.user._id;
    if (req.user.role === "agent") {
      const channels = await Channel.find({ agents: req.user._id }).select("_id");
      filter.$or = [{ assignedTo: req.user._id }, { channel: { $in: channels.map((c) => c._id) } }];
    }
    for (const key of ["channel", "status", "priority"]) {
      if (req.query[key]) filter[key] = req.query[key];
    }
    if (req.query.search) {
      const search = String(req.query.search).trim().slice(0, 100);
      if (search) filter.$text = { $search: search };
    }
    const tickets = await populateTicket(Ticket.find(filter).sort({ updatedAt: -1 }).limit(200));
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
};

exports.createTicket = async (req, res, next) => {
  try {
    if (req.user.role !== "user") {
      return res.status(403).json({ message: "Only students can create tickets" });
    }
    const { title, description, channel, priority = "Medium", issueType = "" } = req.body;
    if (!title || !description || !channel) {
      return res.status(400).json({ message: "Title, description and channel are required" });
    }
    if (!mongoose.isValidObjectId(channel)) return res.status(400).json({ message: "Invalid channel" });
    const existingChannel = await Channel.findById(channel);
    if (!existingChannel) return res.status(404).json({ message: "Channel not found" });
    if (issueType && !existingChannel.issueTypes.includes(issueType)) {
      return res.status(400).json({ message: "Choose an issue type listed for this channel" });
    }
    let submittedFields = req.body.customFields || {};
    if (typeof submittedFields === "string") {
      try {
        submittedFields = JSON.parse(submittedFields);
      } catch {
        return res.status(400).json({ message: "Invalid extra field values" });
      }
    }
    if (!submittedFields || typeof submittedFields !== "object" || Array.isArray(submittedFields)) {
      return res.status(400).json({ message: "Extra field values must be an object" });
    }
    const fieldDefinitions = new Map((existingChannel.extraFields || []).map((field) => [field.key, field]));
    if (Object.keys(submittedFields).some((key) => !fieldDefinitions.has(key))) {
      return res.status(400).json({ message: "Unknown channel-specific field" });
    }
    const customFields = [];
    for (const [key, definition] of fieldDefinitions) {
      const value = submittedFields[key] === undefined || submittedFields[key] === null
        ? ""
        : String(submittedFields[key]).trim();
      if (definition.required && !value) {
        return res.status(400).json({ message: `${definition.label} is required` });
      }
      if (value && definition.type === "number" && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
        return res.status(400).json({ message: `${definition.label} must be a non-negative number` });
      }
      if (value.length > 500) {
        return res.status(400).json({ message: `${definition.label} must be 500 characters or fewer` });
      }
      if (value) customFields.push({ key, value });
    }
    const ticket = await Ticket.create({
      title,
      description,
      channel,
      issueType,
      priority,
      customFields,
      createdBy: req.user._id,
      attachment: req.file
        ? {
            name: req.file.originalname,
            filename: req.file.filename,
            url: "",
            mimeType: req.file.mimetype,
            size: req.file.size,
          }
        : undefined,
    });
    if (ticket.attachment) {
      ticket.attachment.url = `/api/tickets/${ticket._id}/attachment`;
      await ticket.save();
    }
    res.status(201).json({ ticket: await populateTicket(Ticket.findById(ticket._id)) });
  } catch (err) {
    next(err);
  }
};

exports.getTicket = async (req, res, next) => {
  try {
    const ticket = await populateTicket(Ticket.findById(req.params.id));
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (!(await canAccessTicket(req.user, ticket))) {
      return res.status(403).json({ message: "You cannot access this ticket" });
    }
    res.json({ ticket });
  } catch (err) {
    next(err);
  }
};

exports.updateTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (req.user.role === "user") return res.status(403).json({ message: "Only support staff can update tickets" });
    if (!(await canAccessTicket(req.user, ticket))) {
      return res.status(403).json({ message: "You cannot access this ticket" });
    }

    const { status, priority, assignedTo } = req.body;
    if (status !== undefined) {
      if (!["Open", "In Progress", "Resolved", "Closed"].includes(status)) {
        return res.status(400).json({ message: "Invalid ticket status" });
      }
      ticket.status = status;
      ticket.resolvedAt = ["Resolved", "Closed"].includes(status) ? ticket.resolvedAt || new Date() : null;
    }
    if (priority !== undefined) {
      if (!["Low", "Medium", "High", "Urgent"].includes(priority)) {
        return res.status(400).json({ message: "Invalid ticket priority" });
      }
      ticket.priority = priority;
    }
    if (assignedTo !== undefined) {
      if (req.user.role !== "admin") return res.status(403).json({ message: "Only admins can assign agents" });
      if (assignedTo === null || assignedTo === "") ticket.assignedTo = null;
      else {
        if (!mongoose.isValidObjectId(assignedTo)) return res.status(400).json({ message: "Invalid agent" });
        const agent = await User.findOne({ _id: assignedTo, role: "agent" });
        if (!agent) return res.status(400).json({ message: "Assigned user must be an agent" });
        const channel = await Channel.findById(ticket.channel);
        if (!channel.agents.some((id) => id.equals(agent._id))) {
          return res.status(400).json({ message: "Agent must belong to this ticket's channel" });
        }
        ticket.assignedTo = agent._id;
      }
    }
    await ticket.save();
    res.json({ ticket: await populateTicket(Ticket.findById(ticket._id)) });
  } catch (err) {
    next(err);
  }
};

exports.downloadAttachment = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    if (!(await canAccessTicket(req.user, ticket))) {
      return res.status(403).json({ message: "You cannot access this ticket" });
    }
    if (!ticket.attachment?.filename) {
      return res.status(404).json({ message: "Ticket attachment not found" });
    }
    const filePath = path.join(__dirname, "..", "uploads", path.basename(ticket.attachment.filename));
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: "Attachment file is missing" });
    res.download(filePath, ticket.attachment.name, (err) => {
      if (err && !res.headersSent) next(err);
    });
  } catch (err) {
    next(err);
  }
};

exports.canAccessTicket = canAccessTicket;

async function canAccessTicket(user, ticket) {
  if (user.role === "admin") return true;
  if (user.role === "user") return String(ticket.createdBy._id || ticket.createdBy) === String(user._id);
  if (String(ticket.assignedTo?._id || ticket.assignedTo) === String(user._id)) return true;
  const channelId = ticket.channel._id || ticket.channel;
  const channel = await Channel.findOne({ _id: channelId, agents: user._id }).select("_id");
  return Boolean(channel);
}