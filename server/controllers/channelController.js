const Channel = require("../models/Channel");
const User = require("../models/User");

exports.listChannels = async (req, res, next) => {
  try {
    const channels = await Channel.find()
      .populate("agents", "name email role")
      .sort({ name: 1 });
    res.json({ channels });
  } catch (err) {
    next(err);
  }
};

exports.createChannel = async (req, res, next) => {
  try {
    const { name, description = "", agents = [] } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: "Channel name is required" });
    const agentIds = await validateAgents(agents);
    const channel = await Channel.create({ name: name.trim(), description, agents: agentIds });
    res.status(201).json({ channel: await channel.populate("agents", "name email role") });
  } catch (err) {
    next(err);
  }
};

exports.updateChannel = async (req, res, next) => {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel) return res.status(404).json({ message: "Channel not found" });
    const { name, description, agents } = req.body;
    if (name !== undefined) channel.name = name.trim();
    if (description !== undefined) channel.description = description;
    if (agents !== undefined) channel.agents = await validateAgents(agents);
    await channel.save();
    res.json({ channel: await channel.populate("agents", "name email role") });
  } catch (err) {
    next(err);
  }
};

exports.deleteChannel = async (req, res, next) => {
  try {
    const Ticket = require("../models/Ticket");
    const hasTickets = await Ticket.exists({ channel: req.params.id });
    if (hasTickets) {
      return res.status(409).json({ message: "A channel with tickets cannot be deleted" });
    }
    const channel = await Channel.findByIdAndDelete(req.params.id);
    if (!channel) return res.status(404).json({ message: "Channel not found" });
    res.json({ message: "Channel deleted" });
  } catch (err) {
    next(err);
  }
};

async function validateAgents(agents) {
  if (!Array.isArray(agents)) throw Object.assign(new Error("Agents must be a list"), { status: 400 });
  const found = await User.find({ _id: { $in: agents }, role: "agent" }).select("_id");
  if (found.length !== new Set(agents.map(String)).size) {
    throw Object.assign(new Error("Every assigned channel member must be an agent"), { status: 400 });
  }
  return found.map((agent) => agent._id);
}