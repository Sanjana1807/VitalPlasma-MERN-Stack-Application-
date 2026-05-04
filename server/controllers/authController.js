const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/token");
const { getCoordinatesFromCity } = require("../utils/cityCoordinates");
const { logActivity } = require("../utils/activityLogger");
const { resolveCoordinates } = require("../utils/donorMatching");

const AUTH_DEBUG = process.env.AUTH_DEBUG === "true";
const DEV_MODE = process.env.DEV_MODE === "true";

const buildCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000
});

const debugAuth = (...args) => {
  if (AUTH_DEBUG) {
    console.log("[auth]", ...args);
  }
};

const coerceNumber = (value) => {
  const n = typeof value === "string" ? Number(value) : value;
  return Number.isFinite(n) ? n : null;
};

const extractCoordinatesFromBody = (body = {}) => {
  const lat =
    coerceNumber(body.coordinates?.lat) ??
    coerceNumber(body.latitude) ??
    coerceNumber(body.lat);
  const lng =
    coerceNumber(body.coordinates?.lng) ??
    coerceNumber(body.longitude) ??
    coerceNumber(body.lng);

  if (lat == null || lng == null) return null;
  return { lat, lng };
};

const sendAuthResponse = (res, user) => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  res.cookie("refreshToken", refreshToken, buildCookieOptions());

  return res.json({
    token: accessToken,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      email: user.email,
      isApproved: user.isApproved,
      isActive: user.isActive
    }
  });
};

const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role } = req.body;
    if (DEV_MODE) console.log("[register body]", req.body);
    const normalizedEmail = email?.trim().toLowerCase();
    if (!["donor", "hospital"].includes(role)) {
      return res.status(400).json({ message: "Invalid role provided" });
    }
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(400).json({ message: "Email already exists" });

    if (role === "donor") {
      if (!req.body.bloodGroup || !req.body.locationText) {
        return res.status(400).json({ message: "Donor profile details are required" });
      }
    }

    if (role === "hospital") {
      if (!req.body.hospitalName || !req.body.locationText) {
        return res.status(400).json({ message: "Hospital profile details are required" });
      }
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone,
      password,
      role,
      isApproved: role === "hospital" ? false : true
    });

    if (role === "donor") {
      const donorCoords =
        extractCoordinatesFromBody(req.body) ||
        resolveCoordinates({ locationText: req.body.locationText }) ||
        getCoordinatesFromCity(req.body.locationText);
      const donor = await Donor.create({
        user: user._id,
        bloodGroup: req.body.bloodGroup,
        locationText: req.body.locationText,
        coordinates: donorCoords
      });
      await logActivity({
        actor: user._id,
        actorRole: "donor",
        action: "DONOR_REGISTERED",
        entityType: "Donor",
        entityId: donor._id,
        metadata: { bloodGroup: donor.bloodGroup, locationText: donor.locationText }
      });
    }

    if (role === "hospital") {
      const hospitalCoords =
        extractCoordinatesFromBody(req.body) ||
        resolveCoordinates({ locationText: req.body.locationText }) ||
        getCoordinatesFromCity(req.body.locationText);
      const hospital = await Hospital.create({
        user: user._id,
        hospitalName: req.body.hospitalName,
        licenseNumber: req.body.licenseNumber || `LIC-${Date.now()}`,
        address: req.body.locationText,
        coordinates: hospitalCoords
      });
      await logActivity({
        actor: user._id,
        actorRole: "hospital",
        action: "HOSPITAL_REGISTERED",
        entityType: "Hospital",
        entityId: hospital._id,
        metadata: { hospitalName: hospital.hospitalName, locationText: req.body.locationText }
      });
    }

    if (role === "hospital") {
      return res.status(201).json({
        message: "Registration received. An admin will review and approve your hospital account before you can sign in.",
        user: { id: user._id, role: user.role, isApproved: false }
      });
    }

    const accessToken = signAccessToken(user._id);
    const refreshToken = signRefreshToken(user._id);
    res.cookie("refreshToken", refreshToken, buildCookieOptions());
    return res.status(201).json({
      token: accessToken,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        email: user.email,
        isApproved: user.isApproved,
        isActive: user.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    const passwordLooksHashed = typeof user?.password === "string" && /^\$2[aby]\$\d{2}\$/.test(user.password);

    debugAuth("Login attempt", { inputEmail: normalizedEmail });
    debugAuth("Database user", user ? { storedEmail: user.email, passwordIsHashed: passwordLooksHashed } : null);

    if (!user) return res.status(404).json({ message: DEV_MODE ? "User not found" : "Invalid email or password" });

    if (DEV_MODE) {
      debugAuth("DEV_MODE login bypass enabled", { userId: String(user._id) });
      if (!user.isActive) return res.status(403).json({ message: "Account is deactivated. Contact admin." });
      if (user.role === "hospital" && !user.isApproved) return res.status(403).json({ message: "Hospital account pending admin approval." });
      await logActivity({
        actor: user._id,
        actorRole: user.role,
        action: "USER_LOGIN",
        entityType: "User",
        entityId: user._id,
        metadata: { devModeBypass: true }
      });
      return sendAuthResponse(res, user);
    }

    let ok = false;
    if (passwordLooksHashed) {
      ok = await user.comparePassword(password);
    } else {
      ok = password === user.password;
      if (ok) {
        user.password = password;
        await user.save();
        debugAuth("Migrated legacy plain-text password to bcrypt hash", { userId: String(user._id) });
      }
    }

    debugAuth("Password comparison result", { matched: ok });

    if (!ok) return res.status(400).json({ message: "Invalid email or password" });
    if (!user.isActive) return res.status(403).json({ message: "Account is deactivated. Contact admin." });
    if (user.role === "hospital" && !user.isApproved) return res.status(403).json({ message: "Hospital account pending admin approval." });
    await logActivity({
      actor: user._id,
      actorRole: user.role,
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user._id
    });
    return sendAuthResponse(res, user);
  } catch (error) {
    next(error);
  }
};

const me = async (req, res) => {
  return res.json({ user: req.user });
};

const logout = async (req, res, next) => {
  try {
    if (req.user?._id) {
      await logActivity({
        actor: req.user._id,
        actorRole: req.user.role,
        action: "USER_LOGOUT",
        entityType: "User",
        entityId: req.user._id
      });
    }
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax"
    });
    return res.json({ message: "Logged out" });
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const incoming = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incoming) return res.status(401).json({ message: "Refresh token missing" });
    const decoded = verifyRefreshToken(incoming);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "User not found" });
    const accessToken = signAccessToken(user._id);
    return res.json({ token: accessToken, user });
  } catch (error) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
};

module.exports = { register, login, me, logout, refreshToken };
