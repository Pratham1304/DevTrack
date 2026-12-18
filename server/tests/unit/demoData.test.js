const { build, DEMO_DOMAIN } = require("../../scripts/demo-data");
const User = require("../../models/User");
const { Workspace, Project, Issue, STATUSES } = require("../../models/core");
const { Comment, Activity, Notification } = require("../../models/collab");

const NOW = Date.UTC(2026, 11, 18, 12, 0, 0);
const data = build(NOW);
const keys = new Set(data.users.map((u) => u.key));
const codes = new Set(data.issues.map((i) => i.code));
const TYPES = ["Task", "Bug", "Feature", "Improvement"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];

// The demo seed writes straight to the database, so it must respect the same rules the API enforces.
describe("demo dataset", () => {
    it("is deterministic for a given clock", () => {
        expect(JSON.stringify(build(NOW))).toBe(JSON.stringify(data));
    });

    it("has the expected shape", () => {
        expect(data.users).toHaveLength(5);
        expect(data.projects.map((p) => p.name)).toEqual(["E-commerce Platform", "CRM Dashboard", "Mobile Banking App", "Internal HR Portal"]);
        expect(data.issues.length).toBeGreaterThanOrEqual(30);
        expect(data.issues.length).toBeLessThanOrEqual(40);
        expect(data.users.filter((u) => u.role === "owner")).toHaveLength(1);
        expect(new Set(data.users.map((u) => u.role))).toEqual(new Set(["owner", "admin", "member"]));
    });

    it("uses only fictional .example identities", () => {
        for (const u of data.users) expect(u.email.endsWith(`@${DEMO_DOMAIN}`)).toBe(true);
        expect(DEMO_DOMAIN.endsWith(".example")).toBe(true);
    });

    it("uses valid enum values and API-compatible field limits", () => {
        for (const i of data.issues) {
            expect(STATUSES).toContain(i.status);
            expect(TYPES).toContain(i.type);
            expect(PRIORITIES).toContain(i.priority);
            expect(i.title.length).toBeGreaterThanOrEqual(2);
            expect(i.title.length).toBeLessThanOrEqual(120);
            expect(i.description.length).toBeLessThanOrEqual(5000);
        }
        for (const p of data.projects) {
            expect(p.key).toMatch(/^[A-Z]{2,6}$/);
            expect(["Planned", "Active", "On Hold", "Completed"]).toContain(p.status);
            expect(PRIORITIES).toContain(p.priority);
            expect(p.dueDate >= p.startDate).toBe(true);
        }
        for (const c of data.comments) expect(c.text.length).toBeLessThanOrEqual(2000);
    });

    it("covers every type, priority and status", () => {
        expect(new Set(data.issues.map((i) => i.type))).toEqual(new Set(TYPES));
        expect(new Set(data.issues.map((i) => i.priority))).toEqual(new Set(PRIORITIES));
        expect(new Set(data.issues.map((i) => i.status))).toEqual(new Set(STATUSES));
    });

    it("has sequential, unique issue codes matching their project", () => {
        expect(codes.size).toBe(data.issues.length);
        for (const p of data.projects) {
            const mine = data.issues.filter((i) => i.project === p.key);
            expect(mine.map((i) => i.code)).toEqual(mine.map((_, n) => `${p.key}-${n + 1}`));
            expect(mine.length).toBeGreaterThan(0);
        }
    });

    it("references only real members, issues and projects", () => {
        const projectKeys = new Set(data.projects.map((p) => p.key));
        for (const i of data.issues) {
            expect(projectKeys.has(i.project)).toBe(true);
            expect(keys.has(i.reporter)).toBe(true);
            if (i.assignee) expect(keys.has(i.assignee)).toBe(true);
        }
        for (const c of data.comments) { expect(codes.has(c.code)).toBe(true); expect(keys.has(c.author)).toBe(true); }
        for (const e of data.events) { expect(keys.has(e.actor)).toBe(true); if (e.issue) expect(codes.has(e.issue)).toBe(true); }
        for (const n of data.notifications) { expect(keys.has(n.user)).toBe(true); if (n.issue) expect(codes.has(n.issue)).toBe(true); }
    });

    it("has realistic dates: overdue open work, completed work, nothing from the future", () => {
        const open = data.issues.filter((i) => i.status !== "Done");
        expect(open.filter((i) => i.dueDate && i.dueDate.getTime() < NOW).length).toBeGreaterThanOrEqual(3);
        expect(data.issues.filter((i) => i.status === "Done").length).toBeGreaterThanOrEqual(5);
        expect(data.issues.some((i) => i.dueDate === null)).toBe(true);
        expect(data.issues.some((i) => !i.assignee)).toBe(true);
        for (const i of data.issues.filter((x) => x.status === "Done" && x.dueDate)) expect(i.dueDate.getTime()).toBeLessThan(NOW);
        for (const x of [...data.issues, ...data.comments, ...data.events, ...data.notifications]) expect(x.createdAt.getTime()).toBeLessThanOrEqual(NOW);
        const created = Object.fromEntries(data.issues.map((i) => [i.code, i.createdAt.getTime()]));
        for (const c of data.comments) expect(c.createdAt.getTime()).toBeGreaterThan(created[c.code]);
        for (const p of data.projects) for (const i of data.issues.filter((x) => x.project === p.key)) expect(i.createdAt.getTime()).toBeGreaterThan(p.createdAt.getTime());
    });

    it("never notifies the person who caused the event, and mixes read with unread", () => {
        const ev = (n) => data.events.find((e) => e.message === n.message && e.createdAt.getTime() === n.createdAt.getTime());
        for (const n of data.notifications) expect(ev(n).actor).not.toBe(n.user);
        expect(data.notifications.some((n) => n.read)).toBe(true);
        expect(data.notifications.some((n) => !n.read)).toBe(true);
        for (const u of data.users) expect(data.notifications.some((n) => n.user === u.key)).toBe(true);
    });

    it("produces documents that pass the real Mongoose schemas", async () => {
        const oid = () => new (require("mongoose").Types.ObjectId)();
        const ws = oid(), proj = oid(), usr = oid(), iss = oid();
        const docs = [
            new User({ name: data.users[0].name, email: data.users[0].email, password: "TechNova-Demo#2026" }),
            new Workspace({ name: data.workspace.name, members: [{ user: usr, role: "owner" }] }),
            ...data.projects.map((p) => new Project({ ...p, workspace: ws })),
            ...data.issues.map((i) => new Issue({ ...i, workspace: ws, project: proj, assignee: i.assignee ? usr : undefined, reporter: usr })),
            ...data.comments.map((c) => new Comment({ workspace: ws, issue: iss, author: usr, text: c.text })),
            ...data.events.map((e) => new Activity({ workspace: ws, actor: usr, issue: e.issue ? iss : undefined, message: e.message })),
            ...data.notifications.map((n) => new Notification({ user: usr, workspace: ws, message: n.message })),
        ];
        for (const d of docs) await expect(d.validate()).resolves.toBeUndefined();
    });
});
