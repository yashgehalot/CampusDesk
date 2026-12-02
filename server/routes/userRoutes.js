const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { listUsers, updateUserRole } = require("../controllers/userController");

const router = express.Router();

router.use(protect, authorize("admin"));
router.get("/", listUsers);
router.patch("/:id/role", updateUserRole);

module.exports = router;