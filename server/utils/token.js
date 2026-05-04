const jwt = require("jsonwebtoken");

const signAccessToken = (id) =>
  jwt.sign(
    { id, type: "access" },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "15m"
    }
  );

const signRefreshToken = (id) =>
  jwt.sign(
    { id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d"
    }
  );

const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
  if (decoded.type !== "refresh") throw new Error("Invalid token type");
  return decoded;
};

module.exports = { signAccessToken, signRefreshToken, verifyRefreshToken };
