const r = require("express").Router();
const { z } = require("zod");
const User = require("../models/User");
const { Workspace, Project, Issue, STATUSES } = require("../models/core");
const validate = require("../middleware/validate");
const E = require("../utils/ApiError");
const { sendSuccess: ok } = require("../utils/response");

const str = z.string().trim().min(2).max(120);
const email = z.email().toLowerCase();
const body = (shape) => validate({ body: z.object(shape) });
const auth = require("./auth");
r.use("/auth", auth.router);
r.use("/workspaces", auth.requireAuth);

const member = require("../middleware/member");
const log = require("../services/log");
const { Comment } = require("../models/collab");
r.use("/notifications", auth.requireAuth);
r.use(require("./collab"));
r.use(require("./search"));

r.get("/workspaces", async (req, res) => ok(res, await Workspace.find({ "members.user": req.userId })));
r.post("/workspaces", body({ name: str }), async (req, res) =>
  ok(res, await Workspace.create({ name: req.body.name, members: [{ user: req.userId, role: "owner" }] }), { status: 201 }));
r.post("/workspaces/:ws/members", member("owner", "admin"), body({ email, role: z.enum(["admin", "member"]) }), async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) throw E.notFound("That person must register first");
  if (req.ws.members.some((m) => m.user.equals(user._id))) throw E.conflict("Already a member");
  req.ws.members.push({ user: user._id, role: req.body.role });
  await req.ws.save();
  await log(req, `added ${user.name} as ${req.body.role}`, { notify: [user._id] });
  ok(res, req.ws);
});

const meta = {
  description: z.string().max(2000).optional(),
  status: z.enum(["Planned", "Active", "On Hold", "Completed"]).optional(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
  startDate: z.iso.date().nullable().optional(),
  dueDate: z.iso.date().nullable().optional(),
};
const checkDates = ({ startDate, dueDate }) => {
  if (startDate && dueDate && new Date(dueDate) < new Date(startDate)) throw E.badRequest("Due date cannot be earlier than start date");
};
r.get("/workspaces/:ws/projects", member(), async (req, res) => ok(res, await Project.find({ workspace: req.ws._id })));
r.post("/workspaces/:ws/projects", member("owner", "admin"), body({ name: str, key: z.string().regex(/^[A-Z]{2,6}$/), ...meta }), async (req, res) => {
  checkDates(req.body);
  const p = await Project.create({ ...req.body, workspace: req.ws._id });
  await log(req, `created project ${p.name}`);
  ok(res, p, { status: 201 });
});

const fields = {
  title: str,
  description: z.string().max(5000).optional(),
  type: z.enum(["Task", "Bug", "Feature", "Improvement"]).optional(),
  assignee: z.string().regex(/^[a-f0-9]{24}$/).nullable().optional(),
  dueDate: z.iso.date().nullable().optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
};
const checkAssignee = (req) => {
  const id = req.body.assignee;
  if (id && !req.ws.members.some((m) => m.user.equals(id))) throw E.badRequest("Assignee must be a workspace member");
};
const base = "/workspaces/:ws/issues";
r.get(base, member(), async (req, res) => ok(res, await Issue.find({ workspace: req.ws._id }).sort("-createdAt")));
r.post(base, member(), body({ ...fields, project: z.string().regex(/^[a-f0-9]{24}$/) }), async (req, res) => {
  checkAssignee(req);
  const p = await Project.findOneAndUpdate({ _id: req.body.project, workspace: req.ws._id, archivedAt: null }, { $inc: { seq: 1 } }, { returnDocument: "after" });
  if (!p) throw E.notFound("Project not found");
  const issue = await Issue.create({ ...req.body, reporter: req.userId, workspace: req.ws._id, code: `${p.key}-${p.seq}` });
  await log(req, `created ${issue.code}`, { issue: issue._id, notify: [issue.assignee] });
  ok(res, issue, { status: 201 });
});
r.patch(`${base}/:id`, member(), body({ ...fields, title: str.optional() }), async (req, res) => {
  checkAssignee(req);
  const issue = await Issue.findOne({ _id: req.params.id, workspace: req.ws._id });
  if (!issue) throw E.notFound("Issue not found");
  issue.set(req.body);
  const changed = issue.modifiedPaths();
  await issue.save();
  if (changed.length) {
    const what = changed.map((k) => (k === "status" ? `status to ${issue.status}` : k)).join(", ");
    const notify = changed.includes("status") ? [issue.assignee, issue.reporter] : [issue.assignee];
    await log(req, `changed ${what} on ${issue.code}`, { issue: issue._id, notify });
  }
  ok(res, issue);
});
r.delete(`${base}/:id`, member("owner", "admin"), async (req, res) => {
  const issue = await Issue.findOneAndDelete({ _id: req.params.id, workspace: req.ws._id });
  if (!issue) throw E.notFound("Issue not found");
  await Comment.deleteMany({ issue: issue._id });
  await log(req, `deleted ${issue.code}`, { issue: issue._id });
  ok(res);
});
r.get("/workspaces/:ws/members", member(), async (req, res) => {
  await req.ws.populate("members.user", "name email");
  ok(res, req.ws.members);
});
r.delete("/workspaces/:ws/members/:id", member("owner", "admin"), async (req, res) => {
  const m = req.ws.members.find((x) => x.user.equals(req.params.id));
  if (!m) throw E.notFound("Member not found");
  if (m.role === "owner") throw E.forbidden("The owner cannot be removed");
  req.ws.members.pull({ user: m.user });
  await req.ws.save();
  await Issue.updateMany({ workspace: req.ws._id, assignee: m.user }, { assignee: null });
  await log(req, "removed a member");
  ok(res);
});
r.delete("/workspaces/:ws/projects/:id", member("owner", "admin"), async (req, res) => {
  const p = await Project.findOneAndDelete({ _id: req.params.id, workspace: req.ws._id });
  if (!p) throw E.notFound("Project not found");
  await Comment.deleteMany({ issue: { $in: await Issue.distinct("_id", { project: p._id }) } });
  await Issue.deleteMany({ project: p._id });
  await log(req, `deleted project ${p.name}`);
  ok(res);
});
r.patch("/workspaces/:ws", member("owner", "admin"), body({ name: str }), async (req, res) => {
  req.ws.name = req.body.name;
  await req.ws.save();
  await log(req, `renamed the workspace to ${req.ws.name}`);
  ok(res, req.ws);
});
r.patch("/workspaces/:ws/members/:id", member("owner", "admin"), body({ role: z.enum(["admin", "member"]) }), async (req, res) => {
  const m = req.ws.members.find((x) => x.user.equals(req.params.id));
  if (!m) throw E.notFound("Member not found");
  if (m.role === "owner") throw E.forbidden("The owner's role cannot be changed");
  m.role = req.body.role;
  await req.ws.save();
  await log(req, `changed a member's role to ${m.role}`, { notify: [m.user] });
  ok(res);
});
r.patch("/workspaces/:ws/projects/:id", member("owner", "admin"), body({ name: str.optional(), ...meta, archived: z.boolean().optional() }), async (req, res) => {
  const { archived, ...change } = req.body;
  const current = await Project.findOne({ _id: req.params.id, workspace: req.ws._id });
  if (!current) throw E.notFound("Project not found");
  checkDates({ startDate: current.startDate, dueDate: current.dueDate, ...change });
  if (archived !== undefined) change.archivedAt = archived ? new Date() : null;
  const p = await Project.findOneAndUpdate({ _id: req.params.id, workspace: req.ws._id }, change, { returnDocument: "after" });
  if (!p) throw E.notFound("Project not found");
  await log(req, `${archived === undefined ? "updated" : archived ? "archived" : "restored"} project ${p.name}`);
  ok(res, p);
});
module.exports = r;
