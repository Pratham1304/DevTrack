import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
process.env.JWT_ACCESS_SECRET = "test-secret-".repeat(4);
const app = (await import("../../app.js")).default;
let db;
beforeAll(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri("core")); });
afterAll(async () => { await mongoose.disconnect(); await db.stop(); });

const call = (token, method, url, body) => request(app)[method]("/api" + url).set("Authorization", `Bearer ${token}`).send(body);
const register = async (email) => (await call("", "post", "/auth/register", { name: "Test", email, password: "password123" })).body.data.token;

describe("core api", () => {
  it("runs the main flow and isolates workspaces", async () => {
    const a = await register("a@x.com"), b = await register("b@x.com");
    const ws = (await call(a, "post", "/workspaces", { name: "Team" })).body.data._id;
    const p = (await call(a, "post", `/workspaces/${ws}/projects`, { name: "Dev", key: "DEV" })).body.data._id;
    const issue = await call(a, "post", `/workspaces/${ws}/issues`, { title: "First", project: p });
    expect(issue.body.data.code).toBe("DEV-1");
    const url = `/workspaces/${ws}/issues/${issue.body.data._id}`;
    expect((await call(a, "patch", url, { status: "Done" })).body.data.status).toBe("Done");
    expect((await call(b, "patch", url, { status: "Todo" })).status).toBe(404);
    await call(a, "post", `/workspaces/${ws}/members`, { email: "b@x.com", role: "member" });
    expect((await call(b, "delete", url)).status).toBe(403);
    expect((await call(a, "delete", url)).status).toBe(200);
  });
});

describe("sessions", () => {
  const post = (path, c) => request(app).post("/api/auth" + path).set("Cookie", c);
  const login = () => request(app).post("/api/auth/login").send({ email: "c@x.com", password: "password123" });
  it("rotates, detects reuse, logs out and changes password", async () => {
    await register("c@x.com");
    const first = (await login()).headers["set-cookie"];
    const next = await post("/refresh", first);
    expect(next.status).toBe(200);
    expect((await post("/refresh", first)).status).toBe(401);
    expect((await post("/refresh", next.headers["set-cookie"])).status).toBe(401);
    expect((await call(next.body.data.token, "get", "/workspaces")).status).toBe(401);

    const s = await login();
    await post("/logout", s.headers["set-cookie"]);
    expect((await call(s.body.data.token, "get", "/workspaces")).status).toBe(401);

    const t = await login();
    const changed = await call(t.body.data.token, "post", "/auth/password", { current: "password123", password: "newpassword1" });
    expect(changed.status).toBe(200);
    expect((await post("/refresh", t.headers["set-cookie"])).status).toBe(401);
    expect((await login()).status).toBe(401);
  });
});

describe("collaboration", () => {
  it("handles comments, activity, notifications and permissions", async () => {
    const a = await register("d@x.com"), b = await register("e@x.com"), out = await register("f@x.com");
    const ws = (await call(a, "post", "/workspaces", { name: "Collab" })).body.data._id;
    const added = await call(a, "post", `/workspaces/${ws}/members`, { email: "e@x.com", role: "member" });
    const bId = added.body.data.members[1].user;
    const p = (await call(a, "post", `/workspaces/${ws}/projects`, { name: "App", key: "APP" })).body.data._id;
    const issue = (await call(a, "post", `/workspaces/${ws}/issues`, { title: "Task", project: p, assignee: bId })).body.data._id;
    const url = `/workspaces/${ws}/issues/${issue}/comments`;
    const c = (await call(a, "post", url, { text: "Hello" })).body.data._id;

    expect((await call(a, "post", url, { text: " " })).status).toBe(400);
    expect((await call(b, "patch", `${url}/${c}`, { text: "x" })).status).toBe(403);
    expect((await call(b, "delete", `${url}/${c}`)).status).toBe(403);
    expect((await call(out, "get", url)).status).toBe(404);
    expect((await call(out, "get", `/workspaces/${ws}/activity`)).status).toBe(404);
    expect((await call(a, "patch", `${url}/${c}`, { text: "Edited" })).status).toBe(200);
    expect((await call(a, "delete", `${url}/${c}`)).status).toBe(200);
    expect((await call(a, "get", `/workspaces/${ws}/activity?issue=${issue}`)).body.data).toHaveLength(4);

    const inbox = (await call(b, "get", "/notifications")).body.data;
    expect(inbox.unread).toBe(3); // added, assigned, commented
    const nid = inbox.items[0]._id;
    expect((await call(a, "patch", `/notifications/${nid}/read`)).status).toBe(404);
    expect((await call(b, "patch", `/notifications/${nid}/read`)).status).toBe(200);
    await call(b, "patch", "/notifications/read-all");
    expect((await call(b, "get", "/notifications")).body.data.unread).toBe(0);
    await call(a, "delete", `/workspaces/${ws}/members/${bId}`);
    expect((await call(b, "get", "/notifications")).body.data.items).toHaveLength(0);
  });
});

describe("issue search", () => {
  it("combines filters, sorts, paginates and isolates workspaces", async () => {
    const a = await register("g@x.com"), out = await register("h@x.com");
    const make = async (t, key) => {
      const ws = (await call(t, "post", "/workspaces", { name: "Search" })).body.data._id;
      const p = (await call(t, "post", `/workspaces/${ws}/projects`, { name: "Find", key })).body.data._id;
      return { ws, p };
    };
    const mine = await make(a, "SRC"), other = await make(out, "OTH");
    for (const [title, priority, dueDate] of [["login bug", "Low", "2027-01-03"], ["login page", "Critical"], ["login (api)", "High", "2027-01-01"]])
      await call(a, "post", `/workspaces/${mine.ws}/issues`, { title, priority, dueDate, project: mine.p });
    await call(out, "post", `/workspaces/${other.ws}/issues`, { title: "login secret", project: other.p });
    const find = (query, t = a) => call(t, "get", `/workspaces/${mine.ws}/issues/search?${query}`);
    const titles = async (query) => (await find(query)).body.data.map((i) => i.title);

    const first = await find("q=login&sort=priority&limit=2");
    expect(first.body.meta).toEqual({ total: 3, page: 1, limit: 2, totalPages: 2 });
    expect(await titles("q=login&sort=priority&limit=2&page=2")).toEqual(["login bug"]);
    expect(await titles("sort=dueDate&order=asc")).toEqual(["login (api)", "login bug", "login page"]);
    expect(await titles("q=SRC-1&priority=Low&status=Backlog&type=Task&assignee=none")).toEqual(["login bug"]);
    expect(await titles("q=(api)")).toEqual(["login (api)"]);
    expect(await titles("q=login&priority=Low&status=Done")).toEqual([]);

    for (const bad of ["page=0", "limit=101", "status=Nope", "sort=title", "assignee=abc", "workspace=x"])
      expect((await find(bad)).status).toBe(400);
    expect((await find(`project=${other.p}`)).status).toBe(404);
    expect((await find("", out)).status).toBe(404);
    expect((await find("", "bad")).status).toBe(401);
  });
});

describe("project fields", () => {
  it("saves them, validates dates and blocks members from editing", async () => {
    const a = await register("i@x.com"), b = await register("j@x.com");
    const ws = (await call(a, "post", "/workspaces", { name: "Fields" })).body.data._id;
    await call(a, "post", `/workspaces/${ws}/members`, { email: "j@x.com", role: "member" });
    const base = `/workspaces/${ws}/projects`;
    const input = { name: "Site", key: "SITE", priority: "High", startDate: "2027-01-10" };
    expect((await call(a, "post", base, { ...input, dueDate: "2027-01-01" })).status).toBe(400);
    const made = await call(a, "post", base, input);
    expect(made.body.data).toMatchObject({ priority: "High", status: "Active" });
    const url = `${base}/${made.body.data._id}`;
    expect((await call(a, "patch", url, { dueDate: "2027-01-01" })).status).toBe(400);
    expect((await call(a, "patch", url, { status: "On Hold" })).body.data.status).toBe("On Hold");
    expect((await call(b, "patch", url, { status: "Active" })).status).toBe(403);
  });
});
