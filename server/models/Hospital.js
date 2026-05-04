const mongoose = require("mongoose");

const hospitalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    hospitalName: { type: String, required: true },
    licenseNumber: { type: String, required: true },
    address: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    },
    emergencyMode: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hospital", hospitalSchema);
