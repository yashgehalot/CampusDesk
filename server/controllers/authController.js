const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { SMTPClient } = require("emailjs");
const AdminSetup = require("../models/AdminSetup");
const User = require("../models/User");

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const userPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
});

// POST /api/auth/register
// Public signup always creates a normal "user". Agents/admins are promoted by an admin later.
exports.register = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ message: "Email already registered" });
    }
    const user = await User.create({ name, email, password });
    res.status(201).json({ token: signToken(user._id), user: userPayload(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/register-admin
// Only the first admin can self-register; later staff roles are managed by an admin.
exports.registerAdmin = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (typeof name !== "string" || !name.trim() || !email || typeof password !== "string") {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ message: "Email already registered" });
    }

    if (await User.exists({ role: "admin" })) {
      return res.status(409).json({ message: "Admin setup is complete. Sign in with the existing admin account or use Forgot password to recover it." });
    }

    const setupId = "initial-admin";
    const claimId = crypto.randomBytes(16).toString("hex");
    const staleClaimBefore = new Date(Date.now() - 5 * 60 * 1000);
    try {
      const claim = await AdminSetup.findOneAndUpdate(
        {
          _id: setupId,
          completed: { $ne: true },
          $or: [{ claimed: { $ne: true } }, { claimedAt: { $lt: staleClaimBefore } }],
        },
        { $set: { claimed: true, claimId, claimedAt: new Date() } },
        { new: true, upsert: true }
      );
      if (!claim) {
        return res.status(409).json({ message: "Admin setup is already in progress or complete." });
      }
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ message: "Admin setup is already in progress or complete." });
      }
      throw err;
    }

    let user;
    try {
      user = await User.create({ name: name.trim(), email, password, role: "admin" });
    } catch (err) {
      await AdminSetup.updateOne(
        { _id: setupId, claimId },
        { $set: { claimed: false }, $unset: { claimId: "", claimedAt: "" } }
      );
      throw err;
    }
    await AdminSetup.updateOne(
      { _id: setupId, claimId },
      { $set: { completed: true, claimed: false }, $unset: { claimId: "", claimedAt: "" } }
    );
    res.status(201).json({ token: signToken(user._id), user: userPayload(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const { password } = req.body;
    const { loginType } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }
    if (loginType !== undefined && !["student", "staff"].includes(loginType)) {
      return res.status(400).json({ message: "Choose Student or Admin / Staff sign-in" });
    }
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (loginType === "student" && user.role !== "user") {
      return res.status(403).json({ message: "This is an Admin / Staff account. Select Admin / Staff sign-in." });
    }
    if (loginType === "staff" && !["agent", "admin"].includes(user.role)) {
      return res.status(403).json({ message: "This is a Student account. Select Student sign-in." });
    }
    res.json({ token: signToken(user._id), user: userPayload(user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email) return res.status(400).json({ message: "Email address is required" });

    const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
    if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
      return res.status(503).json({ message: "Password recovery email is not configured. Contact your administrator." });
    }
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
      return res.status(503).json({ message: "Password recovery email is not configured correctly. Contact your administrator." });
    }

    const user = await User.findOne({ email }).select("+passwordResetSentAt");
    if (user) {
      const recentRequest = user.passwordResetSentAt
        && Date.now() - user.passwordResetSentAt.getTime() < 60_000;
      if (!recentRequest) {
        const token = crypto.randomBytes(32).toString("hex");
        user.passwordResetToken = crypto.createHash("sha256").update(token).digest("hex");
        user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
        user.passwordResetSentAt = undefined;
        await user.save();

        const clientOrigin = (process.env.CLIENT_URL || "http://localhost:5173").split(",")[0].trim();
        const resetUrl = new URL("/reset-password", clientOrigin);
        resetUrl.searchParams.set("token", token);
        const mailClient = new SMTPClient({
          host: SMTP_HOST,
          port: smtpPort,
          ssl: process.env.SMTP_SECURE === "true",
          tls: process.env.SMTP_SECURE !== "true",
          user: SMTP_USER,
          password: SMTP_PASS,
        });
        try {
          await mailClient.sendAsync({
            from: process.env.SMTP_FROM || SMTP_USER,
            to: user.email,
            subject: "Reset your CampusDesk password",
            text: `Use this link within 30 minutes to reset your CampusDesk password: ${resetUrl.href}`,
          });
        } finally {
          mailClient.close();
        }
        user.passwordResetSentAt = new Date();
        await user.save();
      }
    }

    res.json({ message: "If an account exists for that email, a password reset link has been sent." });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (typeof token !== "string" || !token || typeof newPassword !== "string" || !newPassword) {
      return res.status(400).json({ message: "Reset token and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      passwordResetToken: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetToken +passwordResetExpires +passwordResetSentAt");
    if (!user) {
      return res.status(400).json({ message: "This password reset link is invalid or expired. Request a new one." });
    }

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.passwordResetSentAt = undefined;
    await user.save();
    res.json({ message: "Password reset successfully. You can now sign in." });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
exports.me = (req, res) => res.json({ user: userPayload(req.user) });

// PATCH /api/auth/password
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user || !(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: "Password updated successfully" });
  } catch (err) {
    next(err);
  }
};
