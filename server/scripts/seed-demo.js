/**
 * Demo data seeder for DevTrack ("TechNova Solutions").
 *
 *   npm run seed:demo                  add the demo data (safe to repeat)
 *   npm run seed:demo -- --dry-run     show what would happen, write nothing
 *   npm run seed:demo -- --yes         confirm when the database is remote (e.g. Atlas)
 *   npm run seed:demo:remove           remove ONLY the demo data
 *
 * Safety:
 *  - Additive and idempotent: every record is looked up by a natural key first and
 *    created only if missing. Nothing existing is updated or deleted when seeding.
 *  - Demo records are recognised by the reserved @technova.example email domain and
 *    by a workspace named "TechNova Solutions" owned by a demo user.
 *  - Refuses to run in production without --allow-production.
 *  - Refuses a non-local database unless --yes is given.
 *  - Passwords are hashed by the User model (bcrypt) and are never logged.
 */
const mongoose = require("mongoose");
const { env } = require("../config/env");
const connectDB = require("../config/db");
const User = require("../models/User");
const { Workspace, Project, Issue } = require("../models/core");
const { Comment, Activity, Notification } = require("../models/collab");
const { build, DEMO_DOMAIN, WORKSPACE_NAME, WORKSPACE_AGE_DAYS } = require("./demo-data");

const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);

// Safe diagnostic: inspect arguments without connecting to MongoDB.
if (args.has("--check-args")) {
    console.log("Received CLI arguments:", rawArgs);
    console.log("Recognized --yes:", args.has("--yes"));
    process.exit(0);
}

const DRY = args.has("--dry-run");
const REMOVE = args.has("--remove");
const DEFAULT_PASSWORD = "TechNova-Demo#2026";
const say = (m = "") => console.log(m);
const fail = (m) => { console.error(`\nAborted: ${m}`); process.exitCode = 1; };

const demoEmail = new RegExp(`@${DEMO_DOMAIN.replace(/\./g, "\\.")}$`, "i");
const isLocal = (host) => /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(host);

async function seed() {
    const password = process.env.DEMO_PASSWORD || DEFAULT_PASSWORD;
    if (password.length < 8 || password.length > 72) return fail("DEMO_PASSWORD must be 8-72 characters.");

    // All dates are relative to an anchor time. On a re-run the anchor is recovered from the existing demo
    // workspace, so every record (including its timestamps) is identical and is recognised as already present.
    const probe = build();
    const existingOwner = await User.findOne({ email: probe.users.find((u) => u.role === "owner").email });
    const existingWs = existingOwner && await Workspace.findOne({ name: probe.workspace.name, "members.user": existingOwner._id });
    const data = existingWs ? build(existingWs.createdAt.getTime() + WORKSPACE_AGE_DAYS * 864e5) : probe;
    const made = {}, skipped = {};
    const count = (bucket, name) => { bucket[name] = (bucket[name] || 0) + 1; };

    // Look up by natural key; create only when missing. Unsaved in dry-run mode.
    async function ensure(label, Model, filter, doc, saveOptions) {
        const found = await Model.findOne(filter);
        if (found) { count(skipped, label); return found; }
        const created = new Model(doc);
        if (!DRY) await created.save(saveOptions);
        count(made, label);
        return created;
    }
    const keep = { timestamps: false }; // keep the realistic back-dated createdAt/updatedAt

    // Users
    const users = {};
    for (const u of data.users) {
        users[u.key] = await ensure("users", User, { email: u.email }, { name: u.name, email: u.email, password });
    }
    const id = (key) => users[key]._id;

    // Workspace (matched by name AND demo owner, so a real workspace with the same name is never touched)
    const ownerKey = data.users.find((u) => u.role === "owner").key;
    const ws = await ensure("workspaces", Workspace, { name: data.workspace.name, "members.user": id(ownerKey) }, {
        name: data.workspace.name, members: data.users.map((u) => ({ user: id(u.key), role: u.role })),
        createdAt: data.workspace.createdAt, updatedAt: data.workspace.createdAt
    }, keep);
    if (ws.members.length !== data.users.length || !data.users.every((u) => ws.members.some((m) => m.user.equals(id(u.key))))) {
        say("Note: the existing demo workspace has different members; membership is left unchanged.");
    }

    // Projects and issues
    const projects = {}, issueByCode = {};
    for (const p of data.projects) {
        const seq = data.issues.filter((i) => i.project === p.key).length;
        projects[p.key] = await ensure("projects", Project, { workspace: ws._id, key: p.key }, {
            workspace: ws._id, name: p.name, key: p.key, description: p.description, status: p.status, priority: p.priority,
            startDate: p.startDate, dueDate: p.dueDate, archivedAt: null, seq, createdAt: p.createdAt, updatedAt: p.createdAt
        }, keep);
    }
    for (const i of data.issues) {
        issueByCode[i.code] = await ensure("issues", Issue, { workspace: ws._id, code: i.code }, {
            workspace: ws._id, project: projects[i.project]._id, code: i.code, title: i.title, description: i.description,
            type: i.type, status: i.status, priority: i.priority, dueDate: i.dueDate,
            assignee: i.assignee ? id(i.assignee) : undefined, reporter: id(i.reporter),
            createdAt: i.createdAt, updatedAt: i.createdAt
        }, keep);
    }

    // Comments, activity and notifications (each matched on its identifying fields)
    for (const c of data.comments) {
        const issue = issueByCode[c.code]._id;
        await ensure("comments", Comment, { issue, author: id(c.author), text: c.text }, {
            workspace: ws._id, issue, author: id(c.author), text: c.text, createdAt: c.createdAt, updatedAt: c.createdAt
        }, keep);
    }
    for (const e of data.events) {
        const issue = e.issue ? issueByCode[e.issue]._id : undefined;
        await ensure("activity", Activity, { workspace: ws._id, actor: id(e.actor), message: e.message, issue: issue ?? null, createdAt: e.createdAt }, {
            workspace: ws._id, actor: id(e.actor), issue, message: e.message, createdAt: e.createdAt, updatedAt: e.createdAt
        }, keep);
    }
    for (const n of data.notifications) {
        const issue = n.issue ? issueByCode[n.issue]._id : undefined;
        await ensure("notifications", Notification, { user: id(n.user), workspace: ws._id, message: n.message, issue: issue ?? null, createdAt: n.createdAt }, {
            user: id(n.user), workspace: ws._id, issue, message: n.message, readAt: n.read ? new Date(n.createdAt.getTime() + 36e5) : null,
            createdAt: n.createdAt, updatedAt: n.createdAt
        }, keep);
    }

    const names = ["users", "workspaces", "projects", "issues", "comments", "activity", "notifications"];
    say(`\n${DRY ? "Dry run - nothing was written. Would create" : "Created"} / already present:`);
    for (const k of names) say(`  ${k.padEnd(14)} ${String(made[k] || 0).padStart(4)} / ${skipped[k] || 0}`);
    say(`\nLog in at your DevTrack client with e.g. ${data.users[0].email} (password: see README, or your DEMO_PASSWORD).`);
}

async function remove() {
    const demoUsers = await User.find({ email: demoEmail }).select("_id email");
    const demoIds = demoUsers.map((u) => u._id);
    const workspaces = await Workspace.find({ name: WORKSPACE_NAME, "members.user": { $in: demoIds } });
    const removed = { users: 0, workspaces: 0, projects: 0, issues: 0, comments: 0, activity: 0, notifications: 0, sessions: 0 };
    const demoSet = new Set(demoIds.map(String));

    for (const ws of workspaces) {
        const owner = ws.members.find((m) => m.role === "owner");
        const foreign = ws.members.filter((m) => !demoSet.has(String(m.user)));
        if (!owner || !demoSet.has(String(owner.user))) { say(`Skipping workspace ${ws._id}: not owned by a demo user.`); continue; }
        if (foreign.length) { say(`Skipping workspace ${ws._id}: it has ${foreign.length} non-demo member(s). Remove them from Team first.`); continue; }
        const by = { workspace: ws._id };
        const run = async (key, Model) => { removed[key] += DRY ? await Model.countDocuments(by) : (await Model.deleteMany(by)).deletedCount; };
        await run("notifications", Notification); await run("activity", Activity); await run("comments", Comment);
        await run("issues", Issue); await run("projects", Project);
        if (!DRY) await Workspace.deleteOne({ _id: ws._id });
        removed.workspaces += 1;
    }

    // A demo user is deleted only if no workspace outside the demo set still includes them.
    const stillUsed = new Set((await Workspace.find({ "members.user": { $in: demoIds } }).select("members.user")).flatMap((w) => w.members.map((m) => String(m.user))));
    const deletable = demoIds.filter((u) => DRY || !stillUsed.has(String(u)));
    for (const u of demoIds) if (!deletable.includes(u)) say(`Keeping ${demoUsers.find((x) => x._id.equals(u)).email}: still a member of another workspace.`);
    removed.users = deletable.length;
    if (!DRY && deletable.length) {
        removed.sessions = (await mongoose.connection.collection("refreshtokens").deleteMany({ user: { $in: deletable } })).deletedCount;
        await User.deleteMany({ _id: { $in: deletable } });
    }
    say(`\n${DRY ? "Dry run - nothing was deleted. Would remove" : "Removed"}:`);
    for (const [k, v] of Object.entries(removed)) say(`  ${k.padEnd(14)} ${String(v).padStart(4)}`);
}

async function main() {
    if (env.NODE_ENV === "production" && !args.has("--allow-production")) return fail("NODE_ENV is production. Demo accounts must not exist in production (override with --allow-production only if you are sure).");
    await connectDB();
    try {
        const { host, name } = mongoose.connection;
        say(`Target database: ${name} on ${host}${DRY ? "  [dry run]" : ""}`);
        if (!isLocal(host) && !DRY && !args.has("--yes")) return fail(`${host} is not a local database. Re-run with --yes to confirm you want to ${REMOVE ? "remove demo data from" : "add demo data to"} it.`);
        await (REMOVE ? remove() : seed());
    } finally {
        await connectDB.disconnectDB();
    }
}

main().catch((error) => { console.error(`\nSeed failed: ${error.message}`); process.exitCode = 1; });
