const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
  searchDonors,
  toggleEmergencyMode,
  getHospitalDashboard,
  getHospitalProfile,
  updateHospitalProfile,
  createHospitalProfile
} = require("../controllers/hospitalController");

const router = express.Router();

router.get("/dashboard", authMiddleware, roleMiddleware("hospital"), getHospitalDashboard);
router.get("/profile", authMiddleware, roleMiddleware("hospital"), getHospitalProfile);
router.post("/profile", authMiddleware, roleMiddleware("hospital"), createHospitalProfile);
router.get("/search-donors", authMiddleware, roleMiddleware("hospital"), searchDonors);
router.post("/emergency-toggle", authMiddleware, roleMiddleware("hospital"), toggleEmergencyMode);
router.patch("/profile", authMiddleware, roleMiddleware("hospital"), updateHospitalProfile);
router.put("/profile", authMiddleware, roleMiddleware("hospital"), updateHospitalProfile);

module.exports = router;
