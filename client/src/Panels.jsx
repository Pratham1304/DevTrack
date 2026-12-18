import { useState } from "react";
import { Activity, CircleCheck, CircleDot, FolderKanban, List, Mail, Plus, Trash2, UserCheck, UserPlus, TriangleAlert, Users, Shield } from "lucide-react";
import { Avatar, Busy, Empty, Field, Notice, PageHeader, PasswordInput, RoleBadge, Skeleton, ask, day, when, todayStr } from "./ui";
import { Modal } from "./Views";

export function Stats({ me, issues, projects, loaded = true }) {
  const open = issues.filter((i) => i.status !== "Done");
  const today = todayStr();
  const cards = [
    ["Projects", projects.length, FolderKanban, "indigo"],
    ["Issues", issues.length, List, "violet"],
    ["Open", open.length, CircleDot, "blue"],
    ["Assigned to me", issues.filter((i) => i.assignee === me).length, UserCheck, "slate"],
    ["In progress", issues.filter((i) => i.status === "In Progress").length, Activity, "amber"],
    ["Done", issues.length - open.length, CircleCheck, "green"],
    ["Overdue", open.filter((i) => i.dueDate && i.dueDate.slice(0, 10) < today).length, TriangleAlert, "red"],
  ];
  return (
    <div className="stats">{cards.map(([k, v, Icon, tone]) => (
      <div className="card stat" key={k}>
        <span className={"stat-icon tone-" + tone}><Icon size={20} /></span>
        <div>{loaded ? <strong>{v}</strong> : <Skeleton w="2rem" h="1.4rem" />}<span>{k}</span></div>
      </div>
    ))}</div>
  );
}

/* ---------- Team ---------- */
export function Team({ admin, members, act, me, space, loaded }) {
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [emailErr, setEmailErr] = useState("");
  const add = (e) => {
    e.preventDefault();
    const f = e.target;
    const v = Object.fromEntries(new FormData(f));
    v.email = v.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(v.email)) return setEmailErr("Enter a valid email address.");
    setEmailErr(""); setFail(""); setBusy(true);
    act("/members", "POST", v).then(() => f.reset(), (err) => setFail(err.message)).finally(() => setBusy(false));
  };
  const owner = members.find((m) => m.role === "owner");
  return (
    <>
      <PageHeader title="Team" description={`People with access to ${space?.name || "this workspace"}.`} />
      <div className="two-col">
        <section className="card" aria-label="Members">
          <div className="card-head"><div><h2>Members</h2><p>{members.length} {members.length === 1 ? "person" : "people"}</p></div></div>
          {!loaded ? <div className="card-body"><Skeleton h="2.5rem" /></div> : !members.length ? <Empty icon={Users} title="No members" /> : members.map((m) => (
            <div className="member-row" key={m.user._id}>
              <Avatar name={m.user.name} size="lg" />
              <div className="who"><strong className="truncate">{m.user.name}{m.user._id === me && <span className="muted" style={{ marginLeft: 6, fontWeight: 400 }}>(you)</span>}</strong><small className="truncate">{m.user.email}</small></div>
              <div className="actions">
                {admin && m.role !== "owner"
                  ? <select className="select sm inline" aria-label={`Role for ${m.user.name}`} value={m.role} onChange={(e) => act(`/members/${m.user._id}`, "PATCH", { role: e.target.value }).catch(() => {})}><option value="member">Member</option><option value="admin">Admin</option></select>
                  : <RoleBadge value={m.role} />}
                {admin && m.role !== "owner" && <button className="btn ghost icon sm danger-text" aria-label={`Remove ${m.user.name}`} data-tip="Remove"
                  onClick={() => ask(`${m.user.name} will lose access to this workspace and be unassigned from their issues.`, () => act(`/members/${m.user._id}`, "DELETE"), { title: "Remove this member?", confirm: "Remove member" })}><Trash2 size={16} /></button>}
              </div>
            </div>
          ))}
        </section>
        <div className="stack">
          <section className="card">
            <div className="card-head"><h2>Workspace</h2></div>
            <dl className="kv card-body" style={{ margin: 0 }}>
              <dt>Name</dt><dd>{space?.name}</dd>
              <dt>Owner</dt><dd>{owner?.user.name || "—"}</dd>
              <dt>Members</dt><dd>{members.length}</dd>
              <dt>Created</dt><dd>{space?.createdAt ? when(space.createdAt) : "—"}</dd>
            </dl>
          </section>
          {admin ? (
            <section className="card">
              <div className="card-head"><div><h2>Add a member</h2><p>They must already have a DevTrack account.</p></div></div>
              <form className="card-body form-stack" noValidate onSubmit={add}>
                {fail && <Notice>{fail}</Notice>}
                <Field label="Email" id="m-email" required error={emailErr}>
                  <div className="input-wrap"><Mail size={16} className="lead" /><input id="m-email" name="email" type="email" className="input has-lead" placeholder="teammate@company.com" aria-invalid={!!emailErr} onChange={() => setEmailErr("")} /></div>
                </Field>
                <Field label="Role" id="m-role" hint="Admins can manage members, projects and delete issues."><select id="m-role" name="role" className="select" defaultValue="member"><option value="member">Member</option><option value="admin">Admin</option></select></Field>
                <button className="btn primary" disabled={busy}>{busy ? <Busy on /> : <UserPlus size={16} />}Add member</button>
              </form>
            </section>
          ) : (
            <section className="card card-pad"><div className="cluster" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><Shield size={18} style={{ color: "var(--muted)", flex: "none", marginTop: 2 }} /><p className="muted">Only workspace owners and admins can add, remove or change the role of members.</p></div></section>
          )}
        </div>
      </div>
    </>
  );
}

/* ---------- Issue editor (inside the issue modal) ---------- */
const STATUS_LIST = ["Backlog", "Todo", "In Progress", "In Review", "Done"];
export function IssueFields({ issue = {}, members, errors = {} }) {
  const opts = (name, list) => <select id={"i-" + name} name={name} className="select" defaultValue={issue[name]}>{list.map((o) => <option key={o} value={o}>{o === "Todo" ? "To Do" : o}</option>)}</select>;
  return (
    <>
      <Field label="Status" id="i-status">{opts("status", STATUS_LIST)}</Field>
      <Field label="Priority" id="i-priority">{opts("priority", ["Low", "Medium", "High", "Critical"])}</Field>
      <Field label="Type" id="i-type">{opts("type", ["Task", "Bug", "Feature", "Improvement"])}</Field>
      <Field label="Assignee" id="i-assignee">
        <select id="i-assignee" name="assignee" className="select" defaultValue={issue.assignee || ""}>
          <option value="">Unassigned</option>{members.map((m) => <option key={m.user._id} value={m.user._id}>{m.user.name}</option>)}
        </select>
      </Field>
      <Field label="Due date" id="i-due" error={errors.dueDate}><input id="i-due" name="dueDate" type="date" className="input" defaultValue={day(issue.dueDate)} /></Field>
    </>
  );
}

export function Editor({ issue, members, act, close, admin, project }) {
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [titleErr, setTitleErr] = useState("");
  const save = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (v.title.trim().length < 2) return setTitleErr("Enter a title (at least 2 characters).");
    setTitleErr(""); setFail(""); setBusy(true);
    act(`/issues/${issue._id}`, "PATCH", { ...v, assignee: v.assignee || null, dueDate: v.dueDate || null }).then(close, (err) => { setFail(err.message); setBusy(false); });
  };
  const reporter = members.find((m) => m.user._id === issue.reporter)?.user.name;
  return (
    <form noValidate onSubmit={save}>
      {fail && <div style={{ marginBottom: "1rem" }}><Notice>{fail}</Notice></div>}
      <div className="issue-layout">
        <div className="form-stack">
          <Field label="Title" id="i-title" required error={titleErr}>
            <input id="i-title" name="title" className="input title-input" defaultValue={issue.title} aria-invalid={!!titleErr} maxLength={120} onChange={() => setTitleErr("")} />
          </Field>
          <Field label="Description" id="i-desc" hint="Add context, steps to reproduce or acceptance criteria.">
            <textarea id="i-desc" name="description" className="textarea" style={{ minHeight: "9rem" }} defaultValue={issue.description} placeholder="Describe the issue…" maxLength={5000} />
          </Field>
        </div>
        <aside className="issue-side" aria-label="Issue properties">
          <IssueFields issue={issue} members={members} />
          <div className="hint" style={{ borderTop: "1px solid var(--line)", paddingTop: "0.75rem" }}>
            {project && <div>Project: <b>{project.name}</b></div>}
            {reporter && <div>Reported by <b>{reporter}</b></div>}
            {issue.createdAt && <div>Created {when(issue.createdAt)}</div>}
          </div>
        </aside>
      </div>
      <div className="cluster" style={{ justifyContent: "space-between", marginTop: "1.25rem" }}>
        {admin ? <button type="button" className="btn ghost danger-text" onClick={() => ask(`${issue.code} and all of its comments will be permanently deleted.`, () => act(`/issues/${issue._id}`, "DELETE").then(close), { title: "Delete this issue?", confirm: "Delete issue" })}><Trash2 size={16} />Delete issue</button> : <span />}
        <div className="cluster"><button type="button" className="btn" onClick={close}>Close</button><button className="btn primary" disabled={busy}><Busy on={busy} />Save changes</button></div>
      </div>
    </form>
  );
}

export function CreateIssue({ projects, members, act, close, initialProject }) {
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [titleErr, setTitleErr] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (v.title.trim().length < 2) return setTitleErr("Enter a title (at least 2 characters).");
    setTitleErr(""); setFail("");
    for (const k of ["assignee", "dueDate", "description"]) if (!v[k]) delete v[k];
    setBusy(true);
    act("/issues", "POST", v).then(close, (err) => { setFail(err.message); setBusy(false); });
  };
  return (
    <Modal title="Create issue" description="Add a new issue to a project." close={close}
      footer={projects.length ? <><button type="button" className="btn" onClick={close}>Cancel</button><button form="create-issue" className="btn primary" disabled={busy}><Busy on={busy} />Create issue</button></> : <button className="btn" onClick={close}>Close</button>}>
      {!projects.length ? <Empty icon={FolderKanban} title="Create a project first">Issues belong to a project. <a href="#projects" onClick={close}>Go to Projects</a> to create one.</Empty> :
        <form id="create-issue" noValidate onSubmit={submit} className="form-grid">
          {fail && <div className="span-2"><Notice>{fail}</Notice></div>}
          <Field label="Title" id="c-title" required error={titleErr} className="span-2"><input id="c-title" name="title" className="input" placeholder="Short summary of the issue" autoFocus maxLength={120} aria-invalid={!!titleErr} onChange={() => setTitleErr("")} /></Field>
          <Field label="Project" id="c-project" required><select id="c-project" name="project" className="select" defaultValue={initialProject || projects[0]._id}>{projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select></Field>
          <Field label="Type" id="c-type"><select id="c-type" name="type" className="select" defaultValue="Task">{["Task", "Bug", "Feature", "Improvement"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Priority" id="c-priority"><select id="c-priority" name="priority" className="select" defaultValue="Medium">{["Low", "Medium", "High", "Critical"].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Assignee" id="c-assignee"><select id="c-assignee" name="assignee" className="select" defaultValue=""><option value="">Unassigned</option>{members.map((m) => <option key={m.user._id} value={m.user._id}>{m.user.name}</option>)}</select></Field>
          <Field label="Due date" id="c-due"><input id="c-due" name="dueDate" type="date" className="input" /></Field>
          <span />
          <Field label="Description" id="c-desc" className="span-2"><textarea id="c-desc" name="description" className="textarea" placeholder="Optional details" maxLength={5000} /></Field>
        </form>}
    </Modal>
  );
}

/* ---------- Settings ---------- */
export function NewWorkspace({ onSubmit }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const f = e.target;
    const v = Object.fromEntries(new FormData(f));
    if (v.name.trim().length < 2) return setErr("Enter a name (at least 2 characters).");
    setErr(""); setBusy(true);
    onSubmit(v).then(() => f.reset(), (x) => setErr(x.message)).finally(() => setBusy(false));
  };
  return (
    <form noValidate onSubmit={submit} className="inline-form">
      <Field label="Workspace name" id="nw-name" error={err} className="grow"><input id="nw-name" name="name" className="input" placeholder="e.g. Acme Engineering" maxLength={120} onChange={() => setErr("")} aria-invalid={!!err} /></Field>
      <button className="btn primary" style={{ marginTop: "1.45rem" }} disabled={busy}>{busy ? <Busy on /> : <Plus size={16} />}Create workspace</button>
    </form>
  );
}

export function Settings({ admin, api, run, reload, ws, me, space, role, children }) {
  const [renaming, setRenaming] = useState(false);
  const [nameErr, setNameErr] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwFail, setPwFail] = useState("");
  const [pwErr, setPwErr] = useState({});
  const [pw, setPw] = useState({ current: "", password: "", confirm: "" });
  const rename = (e) => {
    e.preventDefault();
    const f = e.target;
    const v = Object.fromEntries(new FormData(f));
    if (v.name.trim().length < 2) return setNameErr("Enter a name (at least 2 characters).");
    setNameErr(""); setRenaming(true);
    run(api(`/workspaces/${ws}`, "PATCH", v)).then(reload).then(() => f.reset(), () => {}).finally(() => setRenaming(false));
  };
  const changePw = (e) => {
    e.preventDefault();
    const found = {};
    if (!pw.current) found.current = "Enter your current password.";
    if (pw.password.length < 8 || pw.password.length > 72) found.password = "New password must be 8–72 characters.";
    else if (pw.password === pw.current) found.password = "Choose a password different from your current one.";
    if (pw.confirm !== pw.password) found.confirm = "Passwords do not match.";
    setPwErr(found); setPwFail("");
    if (Object.keys(found).length) return;
    setPwBusy(true);
    run(api("/auth/password", "POST", { current: pw.current, password: pw.password })).then(() => setPw({ current: "", password: "", confirm: "" }), (x) => setPwFail(x.message)).finally(() => setPwBusy(false));
  };
  const set = (k) => (e) => { setPw({ ...pw, [k]: e.target.value }); setPwErr({ ...pwErr, [k]: "" }); };
  return (
    <>
      <PageHeader title="Settings" description="Manage your profile, security and workspace." />
      <div className="settings-grid">
        <section className="card">
          <div className="card-head"><div><h2>Profile</h2><p>Your account information</p></div></div>
          <div className="card-body stack" style={{ gap: "1rem" }}>
            <div className="profile-head"><Avatar name={me?.name} size="xl" /><div className="who"><strong style={{ fontSize: "var(--fs-xl)" }}>{me?.name}</strong><small style={{ fontSize: "var(--fs-md)" }}>{me?.email}</small></div></div>
            <dl className="kv" style={{ margin: 0 }}><dt>Role in workspace</dt><dd>{role ? <RoleBadge value={role} /> : "—"}</dd></dl>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><div><h2>Workspace</h2><p>{space?.name}</p></div>{role && <RoleBadge value={role} />}</div>
          <div className="card-body">
            {admin ? (
              <form noValidate onSubmit={rename} className="inline-form">
                <Field label="Rename workspace" id="ws-name" error={nameErr} hint="Visible to everyone in the workspace."><input id="ws-name" name="name" className="input" placeholder={space?.name} maxLength={120} aria-invalid={!!nameErr} onChange={() => setNameErr("")} /></Field>
                <button className="btn" style={{ marginTop: "1.45rem" }} disabled={renaming}><Busy on={renaming} />Rename</button>
              </form>
            ) : <p className="muted">Only workspace owners and admins can rename the workspace.</p>}
          </div>
        </section>
        <section className="card">
          <div className="card-head"><div><h2>Password</h2><p>Changing your password signs you out on other devices.</p></div></div>
          <form noValidate onSubmit={changePw} className="card-body form-stack" style={{ maxWidth: "26rem" }}>
            {pwFail && <Notice>{pwFail}</Notice>}
            <Field label="Current password" id="pw-cur" required error={pwErr.current}><PasswordInput id="pw-cur" name="current" lead={false} value={pw.current} onChange={set("current")} invalid={!!pwErr.current} autoComplete="current-password" /></Field>
            <Field label="New password" id="pw-new" required error={pwErr.password} hint="8–72 characters."><PasswordInput id="pw-new" name="password" lead={false} value={pw.password} onChange={set("password")} invalid={!!pwErr.password} autoComplete="new-password" /></Field>
            <Field label="Confirm new password" id="pw-conf" required error={pwErr.confirm}><PasswordInput id="pw-conf" name="confirm" lead={false} value={pw.confirm} onChange={set("confirm")} invalid={!!pwErr.confirm} autoComplete="new-password" /></Field>
            <div><button className="btn primary" disabled={pwBusy}><Busy on={pwBusy} />Update password</button></div>
          </form>
        </section>
        <section className="card">
          <div className="card-head"><div><h2>Create a workspace</h2><p>Start a separate space for another team or project group.</p></div></div>
          <div className="card-body">{children}</div>
        </section>
      </div>
    </>
  );
}
