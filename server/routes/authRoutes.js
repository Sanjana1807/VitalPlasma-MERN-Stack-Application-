const express = require("express");
const { register, login, me, logout, refreshToken } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const { validateRequired } = require("../middleware/validateMiddleware");

const router = express.Router();

router.post("/register", validateRequired(["name", "email", "phone", "password", "role"]), register);
router.post("/login", validateRequired(["email", "password"]), login);
router.get("/me", authMiddleware, me);
router.post("/logout", authMiddleware, logout);
router.post("/refresh-token", refreshToken);

module.exports = router;
