const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getMyNotifications, markRead, markAllRead } = require("../controllers/notificationController");

const router = express.Router();

router.get("/", authMiddleware, getMyNotifications);
router.patch("/:id/read", authMiddleware, markRead);
router.patch("/read-all", authMiddleware, markAllRead);

module.exports = router;
