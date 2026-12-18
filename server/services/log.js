const { Activity, Notification } = require("../models/collab");

// Records an event and notifies the listed users, skipping the actor and non-members.
module.exports = async (req, message, { issue, notify = [] } = {}) => {
  await Activity.create({ workspace: req.ws._id, actor: req.userId, issue, message });
  const users = [...new Set(notify.filter(Boolean).map(String))]
    .filter((u) => u !== req.userId && req.ws.members.some((m) => m.user.equals(u)));
  await Notification.insertMany(users.map((user) => ({ user, workspace: req.ws._id, issue, message })));
};
