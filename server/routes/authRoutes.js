const express = require("express");
const {
  register,
  registerAdmin,
  login,
  forgotPassword,
  resetPassword,
  me,
  changePassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/register-admin", registerAdmin);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", protect, me);
router.patch("/password", protect, changePassword);

module.exports = router;
