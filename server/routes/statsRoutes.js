const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { getStats } = require("../controllers/statsController");

const router = express.Router();

router.get("/", protect, authorize("admin"), getStats);

module.exports = router;