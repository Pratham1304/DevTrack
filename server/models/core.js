const { model, Schema } = require("mongoose");
const STATUSES = ["Backlog", "Todo", "In Progress", "In Review", "Done"];
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true, index: true });
const Workspace = model("Workspace", new Schema({ name: String, members: [{ _id: false, user: ref("User"), role: String }] }, { timestamps: true }));
const project = new Schema({ workspace: ref("Workspace"), name: String, key: String, description: String, status: { type: String, default: "Active" }, priority: { type: String, default: "Medium" }, startDate: Date, dueDate: Date, archivedAt: { type: Date, default: null }, seq: { type: Number, default: 0 } }, { timestamps: true });
project.index({ workspace: 1, key: 1 }, { unique: true });
const issue = new Schema({ workspace: ref("Workspace"), project: ref("Project"), code: String, title: String, description: String, type: { type: String, default: "Task" }, dueDate: Date,
  reporter: { type: Schema.Types.ObjectId, ref: "User" },
  assignee: { type: Schema.Types.ObjectId, ref: "User" },
  status: { type: String, default: "Backlog" }, priority: { type: String, default: "Medium" } }, { timestamps: true });
for (const key of ["createdAt", "status", "assignee", "dueDate"]) issue.index({ workspace: 1, [key]: 1 });
const Issue = model("Issue", issue);
module.exports = { Workspace, Project: model("Project", project), Issue, STATUSES };
