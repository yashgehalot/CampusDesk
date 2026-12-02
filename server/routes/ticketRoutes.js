const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  listTickets,
  createTicket,
  getTicket,
  downloadAttachment,
  updateTicket,
} = require("../controllers/ticketController");

const router = express.Router();

router.use(protect);
router.get("/", listTickets);
router.post("/", authorize("user"), upload.single("attachment"), createTicket);
router.get("/:id/attachment", downloadAttachment);
router.get("/:id", getTicket);
router.patch("/:id", updateTicket);

module.exports = router;