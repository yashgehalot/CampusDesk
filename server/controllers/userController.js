const User = require("../models/User");
const Channel = require("../models/Channel");

exports.listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("name email role createdAt").sort({ name: 1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
};

exports.updateUserRole = async (req, res, next) => {
  try {
    if (!["user", "agent", "admin"].includes(req.body.role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.role = req.body.role;
    await user.save();
    if (user.role !== "agent") {
      await Channel.updateMany({ agents: user._id }, { $pull: { agents: user._id } });
    }
    res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
};