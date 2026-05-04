const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const checkHospitalApproved = require("../middleware/checkHospitalApproved");
const {
  createRequest,
  getMyRequests,
  donorRespondToRequest,
  markFulfilled,
  getOpenRequests,
  getHospitalRequests,
  getRequestById,
  updateRequestStatus,
  cancelRequest,
  removeRequest,
  updateRequestById
} = require("../controllers/requestController");

const router = express.Router();

router.post("/", authMiddleware, roleMiddleware("hospital"), checkHospitalApproved, createRequest);
router.get("/", authMiddleware, roleMiddleware("admin"), getOpenRequests);
router.get("/my", authMiddleware, roleMiddleware("donor", "hospital", "admin"), getMyRequests);
router.get("/hospital", authMiddleware, roleMiddleware("hospital"), getHospitalRequests);
router.get("/:id", authMiddleware, roleMiddleware("donor", "hospital", "admin"), getRequestById);
router.patch("/:id/respond", authMiddleware, roleMiddleware("donor"), donorRespondToRequest);
router.put("/:id", authMiddleware, roleMiddleware("donor"), updateRequestById);
router.patch("/:id/fulfill", authMiddleware, roleMiddleware("hospital", "admin"), markFulfilled);
router.patch("/:id/status", authMiddleware, roleMiddleware("hospital", "admin"), updateRequestStatus);
router.delete("/:id", authMiddleware, roleMiddleware("hospital"), cancelRequest);
router.delete("/:id/permanent", authMiddleware, roleMiddleware("hospital"), removeRequest);

module.exports = router;
