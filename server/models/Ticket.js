const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true, maxlength: 10000 },
    channel: { type: mongoose.Schema.Types.ObjectId, ref: "Channel", required: true },
    issueType: { type: String, trim: true, default: "" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    customFields: {
      type: [
        new mongoose.Schema(
          {
            key: { type: String, required: true },
            value: { type: String, maxlength: 500 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
    },
    priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    attachment: {
      name: String,
      url: String,
      filename: String,
      mimeType: String,
      size: Number,
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ticketSchema.index({ channel: 1, status: 1, priority: 1, createdAt: -1 });
ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Ticket", ticketSchema);