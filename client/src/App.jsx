import { useEffect, useRef, useState } from "react";
import { BrandMark, AuthForm, AuthShell, Empty, Notice, Overlays, PageHeader, Skeleton, ask, toast } from "./ui";
import { Dashboard, Modal, Projects, ProjectDetail, Table } from "./Views";
import IssueList from "./IssueList";
import Board from "./Board";
import { Discussion, Feed, Notifications } from "./Collab";
import { CreateIssue, Editor, NewWorkspace, Settings, Team } from "./Panels";
import { Sidebar, Topbar } from "./Shell";
import { UserCheck, Building2, LoaderCircle } from "lucide-react";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STATUSES = ["Backlog", "Todo", "In Progress", "In Review", "Done"];

let token = null;
let pending = null;
const send = (path, method, body) => fetch(API + path, { method, credentials: "include", body: body && JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) } });
// One refresh at a time, across tabs too, so rotation is not mistaken for reuse.
const refresh = () => (pending ||= navigator.locks.request("refresh", async () => {
  const json = await (await send("/auth/refresh", "POST")).json();
  token = json.data?.token || null;
  return json.data?.user;
}).finally(() => (pending = null)));

const OFFLINE = "Unable to connect to the server. Please try again.";
const inFlight = new Map();
const done = (path, method) => {
  if (method === "GET" || path.startsWith("/notifications") || (path.startsWith("/auth/") && path !== "/auth/password")) return;
  const what = path === "/auth/password" ? "Password" : path.includes("/comments") ? "Comment" : path.includes("/members") ? "Member" : path.includes("/issues") ? "Issue" : path.includes("/projects") ? "Project" : "Workspace";
  toast(`${what} ${method === "DELETE" ? "removed" : method === "POST" && what !== "Password" ? "added" : "updated"} successfully.`);
};

async function request(path, method, body) {
  let res, json;
  try {
    res = await send(path, method, body);
    if (res.status === 401 && (!path.startsWith("/auth/") || path === "/auth/password")) {
      if (await refresh()) res = await send(path, method, body);
      if (res.status === 401) { dispatchEvent(new Event("expired")); throw new Error("expired"); }
    }
    json = await res.json();
  } catch (e) {
    throw new Error(e.message === "expired" ? "Your session has expired. Please sign in again." : res?.status === 429 ? "Too many requests. Please wait and try again." : OFFLINE);
  }
  if (!json.success) {
    if (res.status >= 500) throw new Error("Something went wrong. Please try again.");
    if (path === "/auth/register" && res.status === 409) throw Object.assign(new Error("This email address is already registered."), { field: "email" });
    if (res.status === 409 && path.endsWith("/projects")) throw new Error("A project with this key already exists in the workspace.");
    throw new Error(json.error.details?.[0]?.message || json.error.message);
  }
  if (json.data?.token) token = json.data.token;
  done(path, method);
  return json.meta ? { items: json.data, ...json.meta } : json.data;
}
// Identical writes that are still in progress share one request, so double clicks cannot duplicate records.
function api(path, method = "GET", body) {
  if (method === "GET") return request(path, method, body);
  const key = method + path + JSON.stringify(body);
  if (!inFlight.has(key)) inFlight.set(key, request(path, method, body).finally(() => inFlight.delete(key)));
  return inFlight.get(key);
}
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [spaces, setSpaces] = useState([]);
  const [ws, setWs] = useState("");
  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [members, setMembers] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState(location.hash.slice(1) || "dashboard");
  const [nav, setNav] = useState(false);
  const [collapsed, setCollapsed] = useState(store.get("dt-collapsed") === "1");
  const [creating, setCreating] = useState(null);
  const [find, setFind] = useState("");
  const [findN, setFindN] = useState(0);
  const [unread, setUnread] = useState(0);
  const [newProject, setNewProject] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const f = () => { setView(location.hash.slice(1) || "dashboard"); setNav(false); setError(""); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    if (!nav) return;
    const k = (e) => e.key === "Escape" && setNav(false);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [nav]);
  const run = (p) => p.then((x) => (setError(""), x)).catch((e) => { setError(e.message); throw e; });

  useEffect(() => { refresh().then((u) => { if (u) { setMe(u); setAuthed(true); } }).catch(() => setError("Cannot reach the server")).finally(() => setReady(true)); }, []);
  useEffect(() => {
    const out = () => { token = null; setAuthed(false); setOpen(null); setCreating(null); setWs(""); setSpaces([]); setUnread(0); setError("Your session has expired. Please sign in again."); };
    addEventListener("expired", out);
    return () => removeEventListener("expired", out);
  }, []);
  const loadSpaces = () => run(api("/workspaces")).then((s) => { setSpaces(s); setWs((c) => c || s[0]?._id || ""); });
  const load = () => run(Promise.all([api(`/workspaces/${ws}/projects`), api(`/workspaces/${ws}/issues`), api(`/workspaces/${ws}/members`)]))
    .then(([p, i, m]) => { setProjects(p); setIssues(i); setMembers(m); }).finally(() => setLoaded(true));
  const act = (path, method, body) => run(api(`/workspaces/${ws}${path}`, method, body)).then(load);
  useEffect(() => { if (authed) loadSpaces().catch(() => {}); }, [authed]);
  useEffect(() => { setLoaded(false); if (ws) load().catch(() => {}); }, [ws]);

  // Unread count for the bell, refreshed every 30 seconds and whenever notifications change.
  useEffect(() => {
    if (!authed) return;
    const get = () => api("/notifications").then((d) => setUnread(d.unread || 0), () => {});
    get();
    const t = setInterval(get, 30000);
    addEventListener("notifs", get);
    return () => { clearInterval(t); removeEventListener("notifs", get); };
  }, [authed]);

  useEffect(() => { if (!open && !creating) setError(""); }, [open, creating]);
  const move = (id, status) => run(api(`/workspaces/${ws}/issues/${id}`, "PATCH", { status })).then(load, () => {});
  const doLogout = () => run(api("/auth/logout", "POST")).then(() => location.reload(), () => {});
  const logout = () => ask("You will need to log in again to continue.", doLogout, { title: "Log out of DevTrack?", confirm: "Log out" });
  const space = spaces.find((x) => x._id === ws);
  const role = space?.members.find((m) => m.user === me?.id)?.role;
  const active = projects.filter((p) => !p.archivedAt);
  const live = issues.filter((i) => active.some((p) => p._id === i.project));
  const admin = role === "owner" || role === "admin";
  const toggle = () => { setCollapsed(!collapsed); store.set("dt-collapsed", collapsed ? "0" : "1"); };
  const projectId = view.startsWith("project/") ? view.slice(8) : "";
  const project = projects.find((p) => p._id === projectId);
  const labels = { dashboard: "Dashboard", mine: "My Issues", projects: "Projects", board: "Board", issues: "All Issues", notifications: "Notifications", team: "Team", settings: "Settings" };
  const crumbs = [{ label: space?.name || "DevTrack", href: "#dashboard" },
    ...(projectId ? [{ label: "Projects", href: "#projects" }, { label: project?.name || "Project" }] : [{ label: labels[view] || "Dashboard" }])];

  // A single Overlays instance lives at the root so toasts survive the switch from the login screen to the app.
  const wrap = (content) => <><Overlays />{content}</>;
  if (!ready) return wrap(<div className="boot"><div className="cluster" style={{ flexDirection: "column", gap: "1rem" }}><BrandMark size={44} /><LoaderCircle className="spin" size={20} style={{ color: "var(--muted)" }} aria-label="Loading" /></div></div>);

  if (!authed) return wrap(
      <AuthShell signup={signup} notice={error}>
        <AuthForm key={String(signup)} signup={signup} onSwitch={() => { setSignup(!signup); setError(""); }}
          submit={(v) => api(`/auth/${signup ? "register" : "login"}`, "POST", v).then((d) => { setError(""); setMe(d.user); setAuthed(true); toast(signup ? `Account created. Welcome to DevTrack, ${d.user.name.split(" ")[0]}!` : `Welcome back, ${d.user.name.split(" ")[0]}.`); })} />
      </AuthShell>
  );

  const newSpace = <NewWorkspace onSubmit={(v) => run(api("/workspaces", "POST", v)).then((x) => { setWs(x._id); return loadSpaces(); })} />;
  const openIssue = (i) => setOpen(i);
  const mine = live.filter((i) => i.assignee === me?.id);

  let page;
  if (!ws) page = <div className="card"><Empty icon={Building2} title="Create your first workspace">A workspace holds your team’s projects and issues.<br /><br /></Empty><div className="card-body" style={{ paddingTop: 0, maxWidth: "30rem", margin: "0 auto" }}>{newSpace}</div></div>;
  else if (projectId) page = <ProjectDetail loaded={loaded} project={project} issues={issues} members={members} open={openIssue} admin={admin} act={act} onCreate={(id) => setCreating({ project: id })}>
    <Feed key={view + issues.map((i) => i.updatedAt).join()} api={api} ws={ws} ids={issues.filter((i) => i.project === projectId).map((i) => i._id)} /></ProjectDetail>;
  else if (view === "projects") page = <Projects projects={projects} issues={issues} members={members} admin={admin} act={act} newSignal={newProject} clearSignal={() => setNewProject(false)} />;
  else if (view === "mine") page = <>
    <PageHeader title="My issues" description="Open and closed issues assigned to you in active projects." />
    <div className="card table-card">{!loaded ? <div className="card-body"><Skeleton h="3rem" /></div> : <Table items={mine} members={members} open={openIssue} empty={<Empty icon={UserCheck} title="Nothing assigned to you">Issues assigned to you will be listed here.</Empty>} />}</div></>;
  else if (view === "issues") page = <IssueList key={ws + find + findN} initial={find} api={api} ws={ws} members={members} projects={active} version={issues} open={openIssue} />;
  else if (view === "notifications") page = <Notifications api={api} go={(n) => { const i = issues.find((x) => x._id === n.issue); if (i) setOpen(i); else toast("That issue is not in this workspace or no longer exists.", true); }} />;
  else if (view === "team") page = <Team loaded={loaded} admin={admin} members={members} act={act} me={me?.id} space={space} />;
  else if (view === "settings") page = <Settings key={ws} admin={admin} api={api} run={run} reload={loadSpaces} ws={ws} me={me} space={space} role={role}>{newSpace}</Settings>;
  else if (view === "board") page = <Board statuses={STATUSES} issues={live} members={members} open={openIssue} move={move} q={q} setQ={setQ} />;
  else page = <Dashboard me={me} space={space} loaded={loaded} issues={live} projects={active} statuses={STATUSES} open={openIssue} onCreate={() => setCreating({})}>
    <Feed key={ws + issues.map((i) => i.updatedAt).join()} api={api} ws={ws} /></Dashboard>;

  return wrap(
    <div className={"shell" + (collapsed ? " collapsed" : "") + (nav ? " drawer" : "")}>
      <Sidebar view={view} spaces={spaces} space={space} setWs={(id) => { setWs(id); if (location.hash.startsWith("#project/")) location.hash = "projects"; }} role={role} me={me} projects={active} unread={unread} collapsed={collapsed} toggle={toggle} closeNav={() => setNav(false)} logout={logout} />
      {nav && <div className="backdrop" onClick={() => setNav(false)} aria-hidden="true" />}
      <div className="content">
        <Topbar crumbs={crumbs} openNav={() => setNav(true)} ws={ws} admin={admin} unread={unread} me={me} logout={logout} searchRef={searchRef}
          onIssue={() => setCreating({})} onProject={() => { setNewProject(true); location.hash = "projects"; }}
          onSearch={(v) => { setFind(v); setFindN((n) => n + 1); location.hash = "issues"; }} />
        <main className="main" id="main">
          {error && <div style={{ marginBottom: "1rem" }}><Notice>{error}</Notice></div>}
          {page}
        </main>
      </div>
      {creating && <CreateIssue projects={active} members={members} act={act} close={() => setCreating(null)} initialProject={creating.project} />}
      {open && <Modal size="lg" title={open.code} description={projects.find((p) => p._id === open.project)?.name} close={() => setOpen(null)}>
        <Editor key={open._id} issue={open} members={members} act={act} admin={admin} project={projects.find((p) => p._id === open.project)} close={() => setOpen(null)} />
        <Discussion key={"d" + open._id} api={api} run={run} ws={ws} issue={open} me={me} />
      </Modal>}
    </div>
  );
}
