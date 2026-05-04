const User = require("../models/User");
const Request = require("../models/Request");
const ActivityLog = require("../models/ActivityLog");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const DonationHistory = require("../models/DonationHistory");
const Notification = require("../models/Notification");
const { logActivity } = require("../utils/activityLogger");

const listUsers = async (req, res, next) => {
  try {
    const { role, approved, q } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (approved === "false") filter.isApproved = false;
    if (approved === "true") filter.isApproved = true;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }
    const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
    const donorUsers = users.filter((u) => u.role === "donor").map((u) => u._id);
    const hospitalUsers = users.filter((u) => u.role === "hospital").map((u) => u._id);
    const [donorProfiles, hospitalProfiles] = await Promise.all([
      Donor.find({ user: { $in: donorUsers } }).select("user isVerified"),
      Hospital.find({ user: { $in: hospitalUsers } }).select("user hospitalName licenseNumber")
    ]);
    const donorMap = new Map(donorProfiles.map((p) => [String(p.user), p.isVerified]));
    const hospitalMap = new Map(hospitalProfiles.map((p) => [String(p.user), p]));
    res.json(
      users.map((user) => {
        const obj = user.toObject();
        if (user.role === "donor") {
          obj.donorVerified = Boolean(donorMap.get(String(user._id)));
          obj.isVerified = obj.donorVerified;
        } else if (user.role === "hospital") {
          const h = hospitalMap.get(String(user._id));
          if (h) obj.hospital = { hospitalName: h.hospitalName, licenseNumber: h.licenseNumber };
          obj.isVerified = Boolean(user.isApproved);
        } else {
          obj.isVerified = true;
        }
        return obj;
      })
    );
  } catch (error) {
    next(error);
  }
};

const approveHospital = async (req, res, next) => {
  try {
    const hospitalUser = await User.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true }).select("-password");
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "HOSPITAL_APPROVED",
      entityType: "User",
      entityId: req.params.id
    });
    res.json(hospitalUser);
  } catch (error) {
    next(error);
  }
};

const rejectHospital = async (req, res, next) => {
  try {
    const hospitalUser = await User.findByIdAndUpdate(req.params.id, { isApproved: false, isActive: false }, { new: true }).select(
      "-password"
    );
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "HOSPITAL_REJECTED",
      entityType: "User",
      entityId: req.params.id
    });
    res.json(hospitalUser);
  } catch (error) {
    next(error);
  }
};

const requestOverview = async (req, res, next) => {
  try {
    const [statusAgg, bloodAgg] = await Promise.all([
      Request.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Request.aggregate([{ $group: { _id: "$bloodGroup", count: { $sum: 1 } } }])
    ]);
    const byStatus = statusAgg.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});
    const byBloodGroup = bloodAgg.reduce((acc, item) => {
      if (item._id) acc[item._id] = item.count;
      return acc;
    }, {});
    res.json({ byStatus, byBloodGroup, raw: statusAgg });
  } catch (error) {
    next(error);
  }
};

const listAllRequests = async (req, res, next) => {
  try {
    const { status, bloodGroup, urgency, q } = req.query;
    const allowedStatuses = ["pending", "accepted", "rejected", "cancelled", "fulfilled"];
    const filter = {};
    if (status && allowedStatuses.includes(status)) filter.status = status;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (urgency) filter.urgency = urgency;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      filter.$or = [{ locationText: regex }, { notes: regex }];
    }
    const requests = await Request.find(filter)
      .sort({ createdAt: -1 })
      .populate({ path: "acceptedDonor", populate: { path: "user", select: "name email" } })
      .populate({ path: "hospital", select: "hospitalName address", populate: { path: "user", select: "name email" } });
    return res.json(
      requests.map((request) => ({
        ...request.toObject(),
        matchedDonorCount: request.matchedDonors.length
      }))
    );
  } catch (error) {
    next(error);
  }
};

const listActivityLogs = async (req, res, next) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(200).populate("actor", "name email role");
    res.json(logs);
  } catch (error) {
    next(error);
  }
};

const verifyDonor = async (req, res, next) => {
  try {
    const donor = await Donor.findOneAndUpdate(
      { user: req.params.id },
      { isVerified: req.body.verify === false ? false : true },
      { new: true }
    ).populate("user", "name email");
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: donor.isVerified ? "DONOR_VERIFIED" : "DONOR_UNVERIFIED",
      entityType: "Donor",
      entityId: donor._id,
      metadata: { donorUserId: req.params.id }
    });

    res.json(donor);
  } catch (error) {
    next(error);
  }
};

const verifyUser = async (req, res, next) => {
  try {
    const verifyTrue = !(req.body?.verify === false || req.body?.isVerified === false);
    const user = await User.findByIdAndUpdate(req.params.id, { isApproved: verifyTrue }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    let donorVerified = null;
    if (user.role === "donor") {
      const donor = await Donor.findOneAndUpdate({ user: user._id }, { isVerified: verifyTrue }, { new: true });
      donorVerified = Boolean(donor?.isVerified);
    }
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: verifyTrue ? "USER_VERIFIED" : "USER_UNVERIFIED",
      entityType: "User",
      entityId: user._id
    });
    const response = user.toObject();
    response.donorVerified = donorVerified;
    response.isVerified = user.role === "donor" ? Boolean(donorVerified) : Boolean(user.isApproved);
    res.json(response);
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    const donor = await Donor.findOne({ user: user._id });
    const hospital = await Hospital.findOne({ user: user._id });

    if (donor) {
      await DonationHistory.deleteMany({ donor: donor._id });
      await Request.deleteMany({ acceptedDonor: donor._id });
      await Request.updateMany(
        { matchedDonors: donor._id },
        {
          $pull: {
            matchedDonors: donor._id,
            donorResponses: { donor: donor._id }
          }
        }
      );
      await Donor.deleteOne({ _id: donor._id });
    }

    if (hospital) {
      await DonationHistory.deleteMany({ hospital: hospital._id });
      await Request.deleteMany({ hospital: hospital._id });
      await Hospital.deleteOne({ _id: hospital._id });
    }

    await Notification.deleteMany({ user: user._id });
    await ActivityLog.deleteMany({ actor: user._id });
    await User.deleteOne({ _id: user._id });
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "USER_DELETED",
      entityType: "User",
      entityId: user._id
    });
    res.json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};

const platformStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      donors,
      hospitals,
      pendingHospitals,
      openRequests,
      activeRequests,
      fulfilledRequests,
      livesSaved
    ] = await Promise.all([
      User.countDocuments(),
      Donor.countDocuments(),
      User.countDocuments({ role: "hospital" }),
      User.countDocuments({ role: "hospital", isApproved: false }),
      Request.countDocuments({ status: "pending" }),
      Request.countDocuments({ status: { $in: ["pending", "accepted"] } }),
      Request.countDocuments({ status: "fulfilled" }),
      DonationHistory.countDocuments()
    ]);
    res.json({
      totalUsers,
      donors,
      totalDonors: donors,
      hospitals,
      totalHospitals: hospitals,
      pendingHospitals,
      openRequests,
      activeRequests,
      fulfilledRequests,
      livesSaved
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listUsers,
  approveHospital,
  rejectHospital,
  requestOverview,
  listAllRequests,
  listActivityLogs,
  verifyDonor,
  verifyUser,
  deleteUser,
  platformStats
};
