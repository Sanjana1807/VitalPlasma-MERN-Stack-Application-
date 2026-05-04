const validateRequired = (requiredFields = []) => (req, res, next) => {
  const missing = requiredFields.filter((field) => req.body[field] === undefined || req.body[field] === "");
  if (missing.length) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }
  next();
};

module.exports = { validateRequired };
