const mongoose = require("mongoose");

const donorResponseSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", required: true },
    status: { type: String, enum: ["accepted", "rejected"], required: true },
    respondedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const requestSchema = new mongoose.Schema(
  {
    hospital: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true },
    bloodGroup: { type: String, required: true },
    locationText: { type: String, required: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    },
    urgency: { type: String, enum: ["normal", "high", "critical"], default: "normal" },
    notes: { type: String, default: "" },
    maxDistanceKm: { type: Number, default: 30 },
    isEmergency: { type: Boolean, default: false },
    matchedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: "Donor" }],
    acceptedDonor: { type: mongoose.Schema.Types.ObjectId, ref: "Donor", default: null },
    donorResponses: [donorResponseSchema],
    acceptedAt: { type: Date, default: null },
    fulfilledAt: { type: Date, default: null },
    status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled", "fulfilled"], default: "pending" }
  },
  { timestamps: true }
);

requestSchema.index({ hospital: 1, status: 1 });
requestSchema.index({ matchedDonors: 1, status: 1 });

module.exports = mongoose.model("Request", requestSchema);
