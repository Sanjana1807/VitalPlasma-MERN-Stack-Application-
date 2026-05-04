const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
  getDonorDashboard,
  updateAvailability,
  getDonorProfile,
  updateDonorProfile,
  searchDonors,
  getDonationHistory,
  createDonorProfile
} = require("../controllers/donorController");

const router = express.Router();

router.get("/dashboard", authMiddleware, roleMiddleware("donor"), getDonorDashboard);
router.get("/profile", authMiddleware, roleMiddleware("donor"), getDonorProfile);
router.post("/profile", authMiddleware, roleMiddleware("donor"), createDonorProfile);
router.patch("/availability", authMiddleware, roleMiddleware("donor"), updateAvailability);
router.patch("/profile", authMiddleware, roleMiddleware("donor"), updateDonorProfile);
router.put("/profile", authMiddleware, roleMiddleware("donor"), updateDonorProfile);
router.get("/search", authMiddleware, roleMiddleware("hospital", "admin"), searchDonors);
router.get("/", authMiddleware, roleMiddleware("hospital", "admin"), searchDonors);
router.get("/history", authMiddleware, roleMiddleware("donor"), getDonationHistory);

module.exports = router;
