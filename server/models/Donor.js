const mongoose = require("mongoose");

const donorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    bloodGroup: { type: String, required: true },
    locationText: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    availabilityStatus: {
      type: String,
      enum: ["available", "busy", "not-available"],
      default: "available"
    },
    isVerified: { type: Boolean, default: false },
    totalDonations: { type: Number, default: 0 }
  },
  { timestamps: true }
);

donorSchema.index({ bloodGroup: 1, availabilityStatus: 1 });
donorSchema.index({ locationText: "text" });

module.exports = mongoose.model("Donor", donorSchema);
