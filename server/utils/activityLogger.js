const ActivityLog = require("../models/ActivityLog");

const logActivity = async ({ actor = null, actorRole = "system", action, entityType, entityId = "", metadata = {} }) => {
  await ActivityLog.create({ actor, actorRole, action, entityType, entityId: String(entityId || ""), metadata });
};

module.exports = { logActivity };
