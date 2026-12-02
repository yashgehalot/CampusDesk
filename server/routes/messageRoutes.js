const express = require("express");
const { protect } = require("../middleware/auth");
const { listMessages, createMessage } = require("../controllers/messageController");

const router = express.Router();

router.use(protect);
router.get("/:ticketId", listMessages);
router.post("/:ticketId", createMessage);

module.exports = router;