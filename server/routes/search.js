const r = require("express").Router();
const { z } = require("zod");
const { Types } = require("mongoose");
const { Issue, Project, STATUSES } = require("../models/core");
const member = require("../middleware/member");
const validate = require("../middleware/validate");
const E = require("../utils/ApiError");
const { sendSuccess: ok } = require("../utils/response");

const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const oid = z.string().regex(/^[a-f0-9]{24}$/);
const query = z.strictObject({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  type: z.enum(["Task", "Bug", "Feature", "Improvement"]).optional(),
  assignee: z.union([oid, z.literal("none")]).optional(),
  project: oid.optional(),
  sort: z.enum(["createdAt", "dueDate", "priority"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

r.get("/workspaces/:ws/issues/search", member(), validate({ query }), async (req, res) => {
  const { q, status, priority, type, assignee, project, sort, order, page, limit } = req.validated.query;
  const workspace = req.ws._id;
  if (project && !(await Project.exists({ _id: project, workspace }))) throw E.notFound("Project not found");

  const archived = await Project.distinct("_id", { workspace, archivedAt: { $ne: null } });
  const filter = { workspace, $and: [{ project: { $nin: archived } }] };
  if (project) filter.$and.push({ project: new Types.ObjectId(project) });
  Object.assign(filter, status && { status }, priority && { priority }, type && { type });
  if (assignee) filter.assignee = assignee === "none" ? null : new Types.ObjectId(assignee);
  if (q) {
    const match = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ title: match }, { code: match }];
  }

  const dir = order === "asc" ? 1 : -1;
  const by = {
    createdAt: { createdAt: dir },
    dueDate: { noDue: 1, dueDate: dir },
    priority: { rank: dir },
  }[sort];
  const [items, total] = await Promise.all([
    Issue.aggregate([
      { $match: filter },
      { $addFields: { rank: { $indexOfArray: [PRIORITIES, "$priority"] }, noDue: { $eq: [{ $ifNull: ["$dueDate", null] }, null] } } },
      { $sort: { ...by, _id: dir } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $project: { rank: 0, noDue: 0 } },
    ]),
    Issue.countDocuments(filter),
  ]);
  ok(res, items, { meta: { total, page, limit, totalPages: Math.ceil(total / limit) } });
});
module.exports = r;
