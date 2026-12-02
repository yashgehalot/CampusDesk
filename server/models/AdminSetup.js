const mongoose = require("mongoose");

const adminSetupSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    claimed: { type: Boolean, default: false },
    completed: { type: Boolean, default: false },
    claimId: { type: String },
    claimedAt: { type: Date },
  },
  { versionKey: false }
);

module.exports = mongoose.model("AdminSetup", adminSetupSchema);
