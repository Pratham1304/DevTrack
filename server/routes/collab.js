const r = require("express").Router();
const { z } = require("zod");
const { Workspace, Issue } = require("../models/core");
const { Comment, Activity, Notification } = require("../models/collab");
const member = require("../middleware/member");
const validate = require("../middleware/validate");
const log = require("../services/log");
const E = require("../utils/ApiError");
const { sendSuccess: ok } = require("../utils/response");
const body = validate({ body: z.object({ text: z.string().trim().min(1).max(2000) }) });

const loadIssue = async (req, res, next) => {
  req.issue = await Issue.findOne({ _id: req.params.id, workspace: req.ws._id });
  if (!req.issue) throw E.notFound("Issue not found");
  next();
};
const own = async (req) => {
  const c = await Comment.findOne({ _id: req.params.cid, issue: req.issue._id });
  if (!c) throw E.notFound("Comment not found");
  if (!c.author.equals(req.userId)) throw E.forbidden("You can only change your own comments");
  return c;
};
const base = "/workspaces/:ws/issues/:id/comments";
r.get(base, member(), loadIssue, async (req, res) =>
  ok(res, await Comment.find({ issue: req.issue._id }).sort("createdAt").populate("author", "name")));
r.post(base, member(), loadIssue, body, async (req, res) => {
  const c = await Comment.create({ workspace: req.ws._id, issue: req.issue._id, author: req.userId, text: req.body.text });
  await log(req, `commented on ${req.issue.code}`, { issue: req.issue._id, notify: [req.issue.assignee, req.issue.reporter] });
  ok(res, c, { status: 201 });
});
r.patch(`${base}/:cid`, member(), loadIssue, body, async (req, res) => {
  const c = await own(req);
  c.text = req.body.text;
  await c.save();
  await log(req, `edited a comment on ${req.issue.code}`, { issue: req.issue._id });
  ok(res, c);
});
r.delete(`${base}/:cid`, member(), loadIssue, async (req, res) => {
  await (await own(req)).deleteOne();
  await log(req, `deleted a comment on ${req.issue.code}`, { issue: req.issue._id });
  ok(res);
});
r.get("/workspaces/:ws/activity", member(), async (req, res) => {
  const filter = { workspace: req.ws._id };
  if (req.query.issue) filter.issue = String(req.query.issue);
  ok(res, await Activity.find(filter).sort("-createdAt").limit(50).populate("actor", "name"));
});

// Only your own notifications, and only from workspaces you still belong to.
const mine = async (req) => ({ user: req.userId, workspace: { $in: await Workspace.distinct("_id", { "members.user": req.userId }) } });
r.get("/notifications", async (req, res) => {
  const filter = await mine(req);
  const [items, unread] = await Promise.all([Notification.find(filter).sort("-createdAt").limit(30), Notification.countDocuments({ ...filter, readAt: null })]);
  ok(res, { items, unread });
});
r.patch("/notifications/read-all", async (req, res) => {
  await Notification.updateMany({ ...(await mine(req)), readAt: null }, { readAt: new Date() });
  ok(res);
});
r.patch("/notifications/:nid/read", async (req, res) => {
  const n = await Notification.findOneAndUpdate({ ...(await mine(req)), _id: req.params.nid }, { readAt: new Date() });
  if (!n) throw E.notFound("Notification not found");
  ok(res);
});
module.exports = r;
