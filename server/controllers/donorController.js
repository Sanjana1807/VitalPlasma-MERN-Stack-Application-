const Donor = require("../models/Donor");
const DonationHistory = require("../models/DonationHistory");
const Request = require("../models/Request");
const { logActivity } = require("../utils/activityLogger");
const { findMatchingDonors, resolveCoordinates } = require("../utils/donorMatching");

const getDonorDashboard = async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });
    const requests = await Request.find({
      $or: [{ matchedDonors: donor._id }, { acceptedDonor: donor._id }]
    })
      .sort({ createdAt: -1 })
      .populate({
        path: "hospital",
        populate: { path: "user", select: "name email phone" }
      })
      .populate({ path: "acceptedDonor", select: "bloodGroup locationText", populate: { path: "user", select: "name email phone" } });
    const history = await DonationHistory.find({ donor: donor._id }).sort({ donatedAt: -1 }).limit(10);
    const shapedRequests = requests.map((request) => {
      const donorResponse = request.donorResponses.find((entry) => String(entry.donor) === String(donor._id));
      return {
        ...request.toObject(),
        donorResponse: donorResponse?.status || null,
        matchedDonorCount: request.matchedDonors.length,
        canRespond:
          request.status === "pending" &&
          !request.acceptedDonor &&
          !donorResponse &&
          request.matchedDonors.some((item) => String(item) === String(donor._id))
      };
    });
    res.json({ donor, requests: shapedRequests, history });
  } catch (error) {
    next(error);
  }
};

const updateAvailability = async (req, res, next) => {
  try {
    const valid = ["available", "busy", "not-available"];
    if (!valid.includes(req.body.availabilityStatus)) {
      return res.status(400).json({ message: "Invalid availability status" });
    }
    const donor = await Donor.findOneAndUpdate(
      { user: req.user._id },
      { availabilityStatus: req.body.availabilityStatus },
      { new: true }
    );
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "DONOR_AVAILABILITY_UPDATED",
      entityType: "Donor",
      entityId: donor._id,
      metadata: { availabilityStatus: donor.availabilityStatus }
    });
    res.json(donor);
  } catch (error) {
    next(error);
  }
};

const getDonorProfile = async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ user: req.user._id }).populate("user", "name email phone");
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });
    res.json(donor);
  } catch (error) {
    next(error);
  }
};

const updateDonorProfile = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.bloodGroup) updates.bloodGroup = req.body.bloodGroup;
    if (req.body.locationText) updates.locationText = req.body.locationText;
    const resolvedCoordinates = resolveCoordinates({
      coordinates: req.body.coordinates,
      locationText: req.body.locationText
    });
    if (resolvedCoordinates) updates.coordinates = resolvedCoordinates;
    if (req.body.availabilityStatus) {
      const valid = ["available", "busy", "not-available"];
      if (!valid.includes(req.body.availabilityStatus)) {
        return res.status(400).json({ message: "Invalid availability status" });
      }
      updates.availabilityStatus = req.body.availabilityStatus;
    }

    const donor = await Donor.findOneAndUpdate({ user: req.user._id }, updates, { new: true }).populate(
      "user",
      "name email phone"
    );
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "DONOR_PROFILE_UPDATED",
      entityType: "Donor",
      entityId: donor._id,
      metadata: { updatedFields: Object.keys(updates) }
    });

    res.json(donor);
  } catch (error) {
    next(error);
  }
};

const searchDonors = async (req, res, next) => {
  try {
    const { bloodGroup, city, availabilityStatus = "available", page = 1, limit = 20, lat, lng, maxDistanceKm = 30 } = req.query;
    const matches = await findMatchingDonors({
      bloodGroup,
      locationText: city,
      coordinates:
        Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) ? { lat: Number(lat), lng: Number(lng) } : undefined,
      maxDistanceKm,
      availabilityStatus
    });
    const start = (Number(page) - 1) * Number(limit);
    const pagedMatches = matches.slice(start, start + Number(limit));
    res.json({ donors: pagedMatches, total: matches.length, page: Number(page), pages: Math.ceil(matches.length / Number(limit)) });
  } catch (error) {
    next(error);
  }
};

const getDonationHistory = async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });
    const history = await DonationHistory.find({ donor: donor._id })
      .sort({ donatedAt: -1 })
      .populate("hospital", "hospitalName address")
      .populate("request", "bloodGroup urgency status createdAt");
    res.json(history);
  } catch (error) {
    next(error);
  }
};

const createDonorProfile = async (req, res, next) => {
  try {
    const existing = await Donor.findOne({ user: req.user._id });
    if (existing) return res.status(409).json({ message: "Donor profile already exists" });
    const coordinates = resolveCoordinates({
      coordinates: req.body.coordinates,
      locationText: req.body.locationText
    });
    const profile = await Donor.create({
      user: req.user._id,
      bloodGroup: req.body.bloodGroup,
      locationText: req.body.locationText,
      coordinates,
      availabilityStatus: req.body.availabilityStatus || "available"
    });
    res.status(201).json(profile);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDonorDashboard,
  updateAvailability,
  getDonorProfile,
  updateDonorProfile,
  searchDonors,
  getDonationHistory,
  createDonorProfile
};
