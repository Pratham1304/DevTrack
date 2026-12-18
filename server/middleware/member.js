const { Workspace } = require("../models/core");
const E = require("../utils/ApiError");

// Loads the workspace only if the caller belongs to it, then checks the role.
module.exports = (...roles) => async (req, res, next) => {
  const ws = await Workspace.findOne({ _id: req.params.ws, "members.user": req.userId });
  if (!ws) throw E.notFound("Workspace not found");
  req.role = ws.members.find((m) => m.user.equals(req.userId)).role;
  if (roles.length && !roles.includes(req.role)) throw E.forbidden();
  req.ws = ws;
  next();
};
