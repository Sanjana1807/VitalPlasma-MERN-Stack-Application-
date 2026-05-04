const Hospital = require("../models/Hospital");

const checkHospitalApproved = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (req.user.role !== "hospital") {
      return res.status(403).json({ message: "Only hospital accounts can perform this action" });
    }
    if (!req.user.isActive) {
      return res.status(403).json({ message: "Account is deactivated. Contact admin." });
    }
    if (!req.user.isApproved) {
      return res.status(403).json({
        success: false,
        message: "Your hospital account is pending admin approval. You cannot create requests yet."
      });
    }
    const hospital = await Hospital.findOne({ user: req.user._id }).select("_id");
    if (!hospital) {
      return res.status(404).json({ message: "Hospital profile not found" });
    }
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = checkHospitalApproved;
