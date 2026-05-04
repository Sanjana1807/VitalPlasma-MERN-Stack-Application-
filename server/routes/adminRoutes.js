const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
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
} = require("../controllers/adminController");

const router = express.Router();

router.get("/users", authMiddleware, roleMiddleware("admin"), listUsers);
router.patch("/approve-hospital/:id", authMiddleware, roleMiddleware("admin"), approveHospital);
router.patch("/reject-hospital/:id", authMiddleware, roleMiddleware("admin"), rejectHospital);
router.get("/request-overview", authMiddleware, roleMiddleware("admin"), requestOverview);
router.get("/requests", authMiddleware, roleMiddleware("admin"), listAllRequests);
router.get("/activity-logs", authMiddleware, roleMiddleware("admin"), listActivityLogs);
router.patch("/verify-donor/:id", authMiddleware, roleMiddleware("admin"), verifyDonor);
router.patch("/users/:id/verify", authMiddleware, roleMiddleware("admin"), verifyUser);
router.delete("/users/:id", authMiddleware, roleMiddleware("admin"), deleteUser);
router.get("/stats", authMiddleware, roleMiddleware("admin"), platformStats);

module.exports = router;
