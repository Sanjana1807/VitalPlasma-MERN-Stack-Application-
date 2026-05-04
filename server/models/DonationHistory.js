const mongoose = require("mongoose");

const donationHistorySchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true },
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: "Request", required: true },
    donatedAt: { type: Date, default: Date.now },
    units: { type: Number, default: 1 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("DonationHistory", donationHistorySchema);
