const { model, Schema } = require("mongoose");
const id = { type: Schema.Types.ObjectId, required: true };
const make = (name, fields, index) => {
  const s = new Schema(fields, { timestamps: true });
  s.index(index);
  return model(name, s);
};
module.exports = {
  Comment: make("Comment", { workspace: id, issue: id, author: { ...id, ref: "User" }, text: String }, { issue: 1, createdAt: 1 }),
  Activity: make("Activity", { workspace: id, issue: Schema.Types.ObjectId, actor: { ...id, ref: "User" }, message: String }, { workspace: 1, createdAt: -1 }),
  Notification: make("Notification", { user: id, workspace: id, issue: Schema.Types.ObjectId, message: String, readAt: { type: Date, default: null } }, { user: 1, createdAt: -1 }),
};
