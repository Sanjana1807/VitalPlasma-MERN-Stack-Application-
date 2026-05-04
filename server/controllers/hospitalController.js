const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { logActivity } = require("../utils/activityLogger");
const { findMatchingDonors, resolveCoordinates } = require("../utils/donorMatching");
const { findCoordinatesByCity } = require("../utils/cityCoordinates");

const searchDonors = async (req, res, next) => {
  try {
    const { bloodGroup, locationText, maxDistanceKm = 25, availabilityStatus = "available", lat, lng } = req.query;
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    const searchCoordinates =
      typeof Number(lat) === "number" &&
      Number.isFinite(Number(lat)) &&
      typeof Number(lng) === "number" &&
      Number.isFinite(Number(lng))
        ? { lat: Number(lat), lng: Number(lng) }
        : undefined;
    const ranked = await findMatchingDonors({
      bloodGroup,
      locationText,
      coordinates: searchCoordinates,
      fallbackCoordinates: hospital.coordinates,
      maxDistanceKm,
      availabilityStatus
    });
    res.json(ranked);
  } catch (error) {
    next(error);
  }
};

const toggleEmergencyMode = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    hospital.emergencyMode = !hospital.emergencyMode;
    await hospital.save();
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: hospital.emergencyMode ? "EMERGENCY_MODE_ENABLED" : "EMERGENCY_MODE_DISABLED",
      entityType: "Hospital",
      entityId: hospital._id
    });

    if (hospital.emergencyMode) {
      const donors = await Donor.find({ availabilityStatus: "available" }).populate("user");
      const payload = {
        type: "emergency",
        title: "Emergency Plasma Alert",
        message: `${hospital.hospitalName} triggered emergency mode`
      };

      await Notification.insertMany(
        donors.map((d) => ({
          user: d.user._id,
          ...payload
        }))
      );

      donors.forEach((donor) => {
        req.io.to(`user:${String(donor.user._id)}`).emit("notification:new", payload);
      });
    }

    res.json({ emergencyMode: hospital.emergencyMode });
  } catch (error) {
    next(error);
  }
};

const getHospitalDashboard = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    const totalDonors = await Donor.countDocuments();
    const activeDonors = await Donor.countDocuments({ availabilityStatus: "available" });
    const approvedHospitals = await User.countDocuments({ role: "hospital", isApproved: true });
    res.json({ hospital, totalDonors, activeDonors, approvedHospitals, emergencyMode: hospital.emergencyMode });
  } catch (error) {
    next(error);
  }
};

const getHospitalProfile = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id }).populate("user", "name email phone isApproved");
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    res.json(hospital);
  } catch (error) {
    next(error);
  }
};

const updateHospitalProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.hospitalName) updates.hospitalName = req.body.hospitalName;
    if (req.body.address) updates.address = req.body.address;
    if (req.body.licenseNumber) updates.licenseNumber = req.body.licenseNumber;
    const resolvedCoordinates = resolveCoordinates({
      coordinates: req.body.coordinates,
      locationText: req.body.address,
      fallbackCoordinates: findCoordinatesByCity(req.body.address)
    });
    if (resolvedCoordinates) updates.coordinates = resolvedCoordinates;

    const hospital = await Hospital.findOneAndUpdate({ user: req.user._id }, updates, { new: true }).populate(
      "user",
      "name email phone isApproved"
    );
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "HOSPITAL_PROFILE_UPDATED",
      entityType: "Hospital",
      entityId: hospital._id,
      metadata: { updatedFields: Object.keys(updates) }
    });

    res.json(hospital);
  } catch (error) {
    next(error);
  }
};

const createHospitalProfile = async (req, res, next) => {
  try {
    const existing = await Hospital.findOne({ user: req.user._id });
    if (existing) return res.status(409).json({ message: "Hospital profile already exists" });
    const coordinates = resolveCoordinates({
      coordinates: req.body.coordinates,
      locationText: req.body.address
    });
    const hospital = await Hospital.create({
      user: req.user._id,
      hospitalName: req.body.hospitalName,
      licenseNumber: req.body.licenseNumber,
      address: req.body.address,
      coordinates
    });
    res.status(201).json(hospital);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchDonors,
  toggleEmergencyMode,
  getHospitalDashboard,
  getHospitalProfile,
  updateHospitalProfile,
  createHospitalProfile
};
