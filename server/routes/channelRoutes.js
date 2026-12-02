const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const {
  listChannels,
  createChannel,
  updateChannel,
  deleteChannel,
} = require("../controllers/channelController");

const router = express.Router();

router.use(protect);
router.get("/", listChannels);
router.post("/", authorize("admin"), createChannel);
router.put("/:id", authorize("admin"), updateChannel);
router.delete("/:id", authorize("admin"), deleteChannel);

module.exports = router;