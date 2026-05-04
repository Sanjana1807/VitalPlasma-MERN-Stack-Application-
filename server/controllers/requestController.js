const Request = require("../models/Request");
const Hospital = require("../models/Hospital");
const Donor = require("../models/Donor");
const DonationHistory = require("../models/DonationHistory");
const Notification = require("../models/Notification");
const { sendEmail } = require("../utils/mailer");
const { sendSMS } = require("../utils/sms");
const { logActivity } = require("../utils/activityLogger");
const { findMatchingDonors, normalizeLocationText, resolveCoordinates } = require("../utils/donorMatching");

const populateHospital = {
  path: "hospital",
  select: "hospitalName address coordinates",
  populate: { path: "user", select: "name email phone" }
};

const populateAcceptedDonor = {
  path: "acceptedDonor",
  select: "bloodGroup locationText availabilityStatus",
  populate: { path: "user", select: "name email phone" }
};

const populateMatchedDonors = {
  path: "matchedDonors",
  select: "bloodGroup locationText availabilityStatus",
  populate: { path: "user", select: "name email phone" }
};

const loadRequestById = (id) =>
  Request.findById(id).populate(populateHospital).populate(populateAcceptedDonor).populate(populateMatchedDonors);

const buildRequestEvent = (request) => ({
  requestId: String(request._id),
  status: request.status,
  bloodGroup: request.bloodGroup,
  acceptedDonorId: request.acceptedDonor?._id ? String(request.acceptedDonor._id) : null
});

const getDonorResponse = (request, donorId) =>
  request.donorResponses.find((entry) => String(entry.donor) === String(donorId)) || null;

const createRequest = async (req, res, next) => {
  try {
    if (!req.user.isApproved) {
      return res.status(403).json({
        message: "Your hospital account is pending admin approval. You cannot create requests yet."
      });
    }
    const { bloodGroup, urgency, notes, locationText, coordinates, maxDistanceKm = 30, isEmergency = false } = req.body;
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });

    const normalizedLocationText = normalizeLocationText(locationText || hospital.address);
    const requestCoordinates = resolveCoordinates({
      coordinates,
      locationText: normalizedLocationText,
      fallbackCoordinates: hospital.coordinates
    });

    const matches = isEmergency
      ? await Donor.find({ availabilityStatus: "available" }).populate("user", "name email phone")
      : await findMatchingDonors({
          bloodGroup,
          locationText: normalizedLocationText,
          coordinates: requestCoordinates,
          fallbackCoordinates: hospital.coordinates,
          maxDistanceKm
        });

    const matchedDonorIds = isEmergency ? matches.map((d) => d._id) : matches.map((item) => item.donor._id);

    const request = await Request.create({
      hospital: hospital._id,
      bloodGroup,
      locationText: normalizedLocationText,
      coordinates: requestCoordinates || undefined,
      urgency,
      notes,
      maxDistanceKm,
      isEmergency,
      matchedDonors: matchedDonorIds
    });

    const notificationPayload = {
      type: isEmergency ? "emergency" : "request",
      title: isEmergency ? "Emergency Plasma Alert" : "New Plasma Request",
      message: isEmergency
        ? `${hospital.hospitalName} triggered an emergency plasma alert. Please check requests and respond ASAP.`
        : `${hospital.hospitalName} needs ${bloodGroup} plasma in ${normalizedLocationText}. Urgency: ${urgency}.`
    };

    await Notification.insertMany(
      (isEmergency ? matches : matches.map((m) => m.donor)).map((donorDoc) => ({
        user: donorDoc.user._id,
        ...notificationPayload
      }))
    );

    const recipients = isEmergency ? matches : matches.map((m) => m.donor);
    recipients.forEach((donorDoc) => {
      req.io.to(`user:${String(donorDoc.user._id)}`).emit("notification:new", notificationPayload);
      req.io.to(`user:${String(donorDoc.user._id)}`).emit("request:updated", buildRequestEvent(request));
    });
    setImmediate(() => {
      recipients.forEach((donorDoc) => {
        sendEmail({
          to: donorDoc.user.email,
          subject: "VitalPlasma+ request alert",
          text: notificationPayload.message
        }).catch((err) => console.error("[notify mail]", err.message));
        sendSMS({ to: donorDoc.user.phone, message: notificationPayload.message }).catch((err) =>
          console.error("[notify sms]", err.message)
        );
      });
    });

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "REQUEST_CREATED",
      entityType: "Request",
      entityId: request._id,
      metadata: { bloodGroup, urgency, matchedDonorCount: matchedDonorIds.length, isEmergency }
    });

    const createdRequest = await loadRequestById(request._id);

    res.status(201).json({
      ...createdRequest.toObject(),
      matchedDonorCount: matchedDonorIds.length
    });
  } catch (error) {
    next(error);
  }
};

const getMyRequests = async (req, res, next) => {
  try {
    if (req.user.role === "donor") {
      const donor = await Donor.findOne({ user: req.user._id });
      if (!donor) return res.status(404).json({ message: "Donor profile not found" });

      const requests = await Request.find({
        $or: [{ matchedDonors: donor._id }, { acceptedDonor: donor._id }]
      })
        .sort({ createdAt: -1 })
        .populate(populateHospital)
        .populate(populateAcceptedDonor);
      return res.json(
        requests.map((request) => {
          const myResponse = getDonorResponse(request, donor._id);
          return {
            ...request.toObject(),
            donorResponse: myResponse?.status || null,
            matchedDonorCount: request.matchedDonors.length,
            canRespond:
              request.status === "pending" &&
              !request.acceptedDonor &&
              !myResponse &&
              request.matchedDonors.some((item) => String(item) === String(donor._id))
          };
        })
      );
    }

    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
      const requests = await Request.find({ hospital: hospital._id })
        .sort({ createdAt: -1 })
        .populate(populateAcceptedDonor)
        .populate(populateMatchedDonors);
      return res.json(
        requests.map((request) => ({
          ...request.toObject(),
          matchedDonorCount: request.matchedDonors.length
        }))
      );
    }

    const allRequests = await Request.find()
      .sort({ createdAt: -1 })
      .populate(populateAcceptedDonor)
      .populate({
        path: "hospital",
        select: "hospitalName address",
        populate: { path: "user", select: "name email" }
      });
    return res.json(
      allRequests.map((request) => ({
        ...request.toObject(),
        matchedDonorCount: request.matchedDonors.length
      }))
    );
  } catch (error) {
    next(error);
  }
};

const donorRespondToRequest = async (req, res, next) => {
  try {
    if (!["accept", "reject"].includes(req.body.action)) {
      return res.status(400).json({ message: "Action must be accept or reject" });
    }
    const donor = await Donor.findOne({ user: req.user._id });
    if (!donor) return res.status(404).json({ message: "Donor profile not found" });

    const request = await Request.findOne({
      _id: req.params.id,
      $or: [{ matchedDonors: donor._id }, { acceptedDonor: donor._id }]
    }).populate(populateHospital);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (["fulfilled", "cancelled", "rejected"].includes(request.status)) {
      return res.status(400).json({ message: "This request is no longer active" });
    }

    const existingResponseIndex = request.donorResponses.findIndex((entry) => String(entry.donor) === String(donor._id));

    if (req.body.action === "accept") {
      if (request.acceptedDonor && String(request.acceptedDonor) !== String(donor._id)) {
        return res.status(409).json({ message: "Another donor has already accepted this request" });
      }

      request.acceptedDonor = donor._id;
      request.acceptedAt = new Date();
      request.status = "accepted";
    } else {
      if (request.acceptedDonor && String(request.acceptedDonor) === String(donor._id)) {
        return res.status(400).json({ message: "Accepted requests cannot be rejected" });
      }
    }

    const responseEntry = {
      donor: donor._id,
      status: req.body.action === "accept" ? "accepted" : "rejected",
      respondedAt: new Date()
    };

    if (existingResponseIndex >= 0) {
      request.donorResponses[existingResponseIndex] = responseEntry;
    } else {
      request.donorResponses.push(responseEntry);
    }

    const rejectedDonorIds = request.donorResponses
      .filter((entry) => entry.status === "rejected")
      .map((entry) => String(entry.donor));
    const allRejected =
      request.matchedDonors.length > 0 &&
      request.matchedDonors.every((matchedDonorId) => rejectedDonorIds.includes(String(matchedDonorId)));

    if (!request.acceptedDonor && allRejected) {
      request.status = "rejected";
    }

    await request.save();

    const message =
      req.body.action === "accept"
        ? `${req.user.name} accepted your plasma request for ${request.bloodGroup}.`
        : `${req.user.name} rejected your plasma request for ${request.bloodGroup}.`;
    const hospitalNotification = {
      user: request.hospital.user._id,
      type: "request",
      title: request.status === "accepted" ? "Donor Accepted Request" : "Donor Rejected Request",
      message
    };
    await Notification.create(hospitalNotification);
    req.io.to(`user:${String(request.hospital.user._id)}`).emit("notification:new", hospitalNotification);
    req.io.to(`user:${String(request.hospital.user._id)}`).emit("request:updated", buildRequestEvent(request));
    setImmediate(() => {
      sendEmail({
        to: request.hospital.user.email,
        subject: "VitalPlasma+ request update",
        text: message
      }).catch((err) => console.error("[notify mail]", err.message));
      sendSMS({ to: request.hospital.user.phone, message }).catch((err) =>
        console.error("[notify sms]", err.message)
      );
    });

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: req.body.action === "accept" ? "REQUEST_ACCEPTED" : "REQUEST_REJECTED",
      entityType: "Request",
      entityId: request._id
    });
    const refreshedRequest = await loadRequestById(request._id);
    res.json({
      ...refreshedRequest.toObject(),
      donorResponse: responseEntry.status,
      matchedDonorCount: refreshedRequest.matchedDonors.length
    });
  } catch (error) {
    next(error);
  }
};

// Compatibility: PUT /api/requests/:id { requestStatus: "accepted"|"rejected" }
// Uses the same logic as donorRespondToRequest.
const updateRequestById = async (req, res, next) => {
  const incoming = req.body?.requestStatus || req.body?.status;
  if (incoming === "accepted") req.body.action = "accept";
  if (incoming === "rejected") req.body.action = "reject";
  return donorRespondToRequest(req, res, next);
};

const markFulfilled = async (req, res, next) => {
  try {
    const request = await Request.findById(req.params.id).populate(populateAcceptedDonor);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital || String(request.hospital) !== String(hospital._id)) {
        return res.status(403).json({ message: "You cannot fulfill this request" });
      }
    }
    if (!["accepted", "fulfilled"].includes(request.status) || !request.acceptedDonor) {
      return res.status(400).json({ message: "Only accepted requests can be completed" });
    }
    if (request.status === "fulfilled") return res.json(request);
    request.status = "fulfilled";
    request.fulfilledAt = new Date();
    await request.save();

    const donor = await Donor.findById(request.acceptedDonor);
    donor.totalDonations += 1;
    await donor.save();

    await DonationHistory.create({
      donor: donor._id,
      hospital: request.hospital,
      request: request._id
    });

    const donorNotification = {
      user: request.acceptedDonor.user._id,
      type: "request",
      title: "Donation Marked Completed",
      message: `Your donation request for ${request.bloodGroup} has been marked completed.`
    };
    await Notification.create(donorNotification);
    req.io.to(`user:${String(request.acceptedDonor.user._id)}`).emit("notification:new", donorNotification);
    req.io.to(`user:${String(request.acceptedDonor.user._id)}`).emit("request:updated", buildRequestEvent(request));

    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "REQUEST_FULFILLED",
      entityType: "Request",
      entityId: request._id
    });

    const refreshedRequest = await loadRequestById(request._id);
    res.json({
      ...refreshedRequest.toObject(),
      matchedDonorCount: refreshedRequest.matchedDonors.length
    });
  } catch (error) {
    next(error);
  }
};

const getOpenRequests = async (req, res, next) => {
  try {
    const requests = await Request.find({ status: { $in: ["pending", "accepted"] } })
      .sort({ createdAt: -1 })
      .populate({ path: "hospital", select: "hospitalName address", populate: { path: "user", select: "name email" } })
      .populate({ path: "acceptedDonor", select: "bloodGroup locationText", populate: { path: "user", select: "name email" } });
    res.json(
      requests.map((request) => ({
        ...request.toObject(),
        matchedDonorCount: request.matchedDonors.length
      }))
    );
  } catch (error) {
    next(error);
  }
};

const getHospitalRequests = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    const requests = await Request.find({ hospital: hospital._id })
      .sort({ createdAt: -1 })
      .populate(populateAcceptedDonor)
      .populate(populateMatchedDonors);
    res.json(
      requests.map((request) => ({
        ...request.toObject(),
        matchedDonorCount: request.matchedDonors.length
      }))
    );
  } catch (error) {
    next(error);
  }
};

const getRequestById = async (req, res, next) => {
  try {
    const request = await loadRequestById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital || String(request.hospital._id) !== String(hospital._id)) {
        return res.status(403).json({ message: "You cannot view this request" });
      }
    }
    if (req.user.role === "donor") {
      const donor = await Donor.findOne({ user: req.user._id });
      const isMatched =
        donor &&
        (request.matchedDonors.some((item) => String(item._id) === String(donor._id)) ||
          (request.acceptedDonor && String(request.acceptedDonor._id) === String(donor._id)));
      if (!isMatched) {
        return res.status(403).json({ message: "You cannot view this request" });
      }
    }
    res.json(request);
  } catch (error) {
    next(error);
  }
};

const updateRequestStatus = async (req, res, next) => {
  try {
    const requestedStatus = req.body.requestStatus || req.body.status;
    const valid = ["cancelled", "fulfilled"];
    if (!valid.includes(requestedStatus)) {
      return res.status(400).json({ message: "Only cancelled or fulfilled statuses can be set manually" });
    }
    if (requestedStatus === "fulfilled") {
      return markFulfilled(req, res, next);
    }

    const request = await Request.findById(req.params.id).populate(populateHospital);
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital || String(request.hospital._id) !== String(hospital._id)) {
        return res.status(403).json({ message: "You cannot update this request" });
      }
    }
    request.status = "cancelled";
    await request.save();
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "REQUEST_STATUS_UPDATED",
      entityType: "Request",
      entityId: request._id,
      metadata: { status: request.status }
    });
    res.json(request);
  } catch (error) {
    next(error);
  }
};

const cancelRequest = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    const request = await Request.findOne({ _id: req.params.id, hospital: hospital._id });
    if (!request) return res.status(404).json({ message: "Request not found" });
    request.status = "cancelled";
    await request.save();
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "REQUEST_CANCELLED",
      entityType: "Request",
      entityId: request._id
    });
    res.json({ message: "Request cancelled", request });
  } catch (error) {
    next(error);
  }
};

const removeRequest = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ user: req.user._id });
    if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
    const request = await Request.findOne({ _id: req.params.id, hospital: hospital._id });
    if (!request) return res.status(404).json({ message: "Request not found" });
    if (request.status === "accepted") {
      return res.status(400).json({
        message: "Cancel this request first so the assigned donor is notified, then delete it."
      });
    }
    await Request.deleteOne({ _id: request._id });
    await logActivity({
      actor: req.user._id,
      actorRole: req.user.role,
      action: "REQUEST_DELETED",
      entityType: "Request",
      entityId: request._id
    });
    res.json({ message: "Request deleted", id: String(request._id) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRequest,
  getMyRequests,
  donorRespondToRequest,
  updateRequestById,
  markFulfilled,
  getOpenRequests,
  getHospitalRequests,
  getRequestById,
  updateRequestStatus,
  cancelRequest,
  removeRequest
};
