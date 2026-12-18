import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, Calendar, Ellipsis, FolderKanban, LayoutGrid, List as ListIcon, Pencil, Plus, Search, Trash2, X, CircleAlert } from "lucide-react";
import { Stats } from "./Panels";
import { Avatar, AvatarStack, Busy, Empty, Field, Menu, Notice, PageHeader, PriorityBadge, Skeleton, StatusBadge, ask, cx, day, fmtDay, todayStr } from "./ui";

/* ---------- Modal: one dialog shell for every form ---------- */
export function Modal({ title, description, close, size = "", footer, children }) {
  return (
    <dialog className={cx("modal", size)} ref={(d) => d && !d.open && d.showModal()} onClose={close} aria-label={title}
      onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="modal-head">
        <div style={{ flex: 1, minWidth: 0 }}><h2>{title}</h2>{description && <p>{description}</p>}</div>
        <button type="button" className="btn ghost icon sm" aria-label="Close" onClick={close}><X size={18} /></button>
      </div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-foot">{footer}</div>}
    </dialog>
  );
}

/* ---------- Issue table (used by My Issues, All Issues and project detail) ---------- */
export function Table({ items, members, open, empty }) {
  if (!items.length) return empty || <Empty icon={ListIcon} title="No issues here yet">Issues you create will show up in this list.</Empty>;
  const today = todayStr();
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr>{["ID", "Title", "Status", "Priority", "Type", "Assignee", "Due"].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{items.map((i) => {
        const who = members.find((m) => m.user._id === i.assignee)?.user.name;
        const late = i.dueDate && i.status !== "Done" && day(i.dueDate) < today;
        return (
          <tr key={i._id} className="clickable" onClick={() => open(i)}>
            <td><span className="code">{i.code}</span></td>
            <td className="title-cell"><button className="title-btn" onClick={(e) => { e.stopPropagation(); open(i); }}>{i.title}</button></td>
            <td><StatusBadge value={i.status} /></td>
            <td><PriorityBadge value={i.priority} /></td>
            <td><span className="badge type">{i.type}</span></td>
            <td>{who ? <span className="person"><Avatar name={who} size="sm" /><span className="truncate">{who}</span></span> : <span className="muted">Unassigned</span>}</td>
            <td style={{ whiteSpace: "nowrap" }} className={late ? "overdue" : ""}>{i.dueDate ? fmtDay(i.dueDate) : <span className="muted">—</span>}</td>
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}

/* ---------- Dashboard ---------- */
const STATUS_COLORS = { Backlog: "#94a3b8", Todo: "#38bdf8", "In Progress": "#f59e0b", "In Review": "#8b5cf6", Done: "#22c55e" };
const PRIORITY_COLORS = { Low: "#94a3b8", Medium: "#3b82f6", High: "#f97316", Critical: "#dc2626" };

function Donut({ data, total }) {
  const R = 40, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut" role="img" aria-label={`${total} issues: ` + data.map((d) => `${d.n} ${d.label}`).join(", ")}>
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={R} fill="none" stroke="#eef1f6" strokeWidth="13" />
        {total > 0 && data.filter((d) => d.n).map((d) => {
          const len = (d.n / total) * C;
          const el = <circle key={d.label} cx="50" cy="50" r={R} fill="none" stroke={d.color} strokeWidth="13" strokeDasharray={`${Math.max(len - 1.2, 0.1)} ${C}`} strokeDashoffset={-acc} />;
          acc += len;
          return el;
        })}
      </svg>
      <div className="donut-center"><strong>{total}</strong><span>issues</span></div>
    </div>
  );
}
const HBar = ({ label, n, total, color, to }) => {
  const pct = total ? Math.round((n / total) * 100) : 0;
  return (
    <div>
      <div className="hbar-top"><span className="truncate">{to ? <a href={to} style={{ color: "inherit" }}>{label}</a> : label}</span><span>{n}/{total} · {pct}%</span></div>
      <div className="track" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + "%", background: color }} /></div>
    </div>
  );
};
export const Progress = HBar;

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

export function Dashboard({ me, space, issues, projects, statuses, loaded, onCreate, open, children }) {
  const today = todayStr();
  const due = issues.filter((i) => i.status !== "Done" && day(i.dueDate) >= today).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const byStatus = statuses.map((s) => ({ label: s === "Todo" ? "To Do" : s, n: issues.filter((i) => i.status === s).length, color: STATUS_COLORS[s] }));
  const first = me?.name?.split(" ")[0];
  return (
    <>
      <div className="welcome">
        <div style={{ position: "relative", zIndex: 1 }}>
          <h1>{greeting()}{first ? `, ${first}` : ""}</h1>
          <p>Here’s what’s happening in <strong>{space?.name}</strong> · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <button className="btn" onClick={() => onCreate()}><Plus size={16} />Create issue</button>
      </div>
      <Stats me={me?.id} issues={issues} projects={projects} loaded={loaded} />
      <div className="dash-grid">
        <section className="card" aria-labelledby="h-status">
          <div className="card-head"><div><h2 id="h-status">Issues by status</h2><p>Where work currently stands</p></div></div>
          <div className="card-body">
            {!loaded ? <Skeleton h="9rem" /> : <div className="donut-row">
              <Donut data={byStatus} total={issues.length} />
              <ul className="legend">{byStatus.map((d) => <li key={d.label}><span className="sw" style={{ background: d.color }} />{d.label}<b>{d.n}</b></li>)}</ul>
            </div>}
          </div>
        </section>
        <section className="card" aria-labelledby="h-pri">
          <div className="card-head"><div><h2 id="h-pri">Issues by priority</h2><p>How urgent the work is</p></div></div>
          <div className="card-body">
            {!loaded ? <Skeleton h="9rem" /> : !issues.length ? <Empty compact icon={ListIcon} title="No issues yet" /> :
              <div className="bars">{["Critical", "High", "Medium", "Low"].map((x) => <HBar key={x} label={x} n={issues.filter((i) => i.priority === x).length} total={issues.length} color={PRIORITY_COLORS[x]} />)}</div>}
          </div>
        </section>
        <section className="card" aria-labelledby="h-prog">
          <div className="card-head"><div><h2 id="h-prog">Project progress</h2><p>Completed issues per project</p></div><a href="#projects" className="btn ghost sm">View all</a></div>
          <div className="card-body">
            {!loaded ? <Skeleton h="9rem" /> : !projects.length ? <Empty compact icon={FolderKanban} title="No projects yet">Projects will appear here once created.</Empty> :
              <div className="bars">{projects.slice(0, 6).map((p) => { const l = issues.filter((i) => i.project === p._id); return <HBar key={p._id} label={p.name} to={"#project/" + p._id} n={l.filter((i) => i.status === "Done").length} total={l.length} color="var(--accent)" />; })}</div>}
          </div>
        </section>
        <section className="card" aria-labelledby="h-due">
          <div className="card-head"><div><h2 id="h-due">Upcoming deadlines</h2><p>Next open issues due</p></div></div>
          <div className="card-body">
            {!loaded ? <Skeleton h="9rem" /> : !due.length ? <Empty compact icon={Calendar} title="Nothing due">No upcoming deadlines on open issues.</Empty> :
              <ul className="list">{due.map((i) => {
                const d = new Date(day(i.dueDate) + "T00:00:00");
                return (
                  <li key={i._id}>
                    <div className="date-tile" aria-hidden="true"><b>{d.getDate()}</b><span>{d.toLocaleDateString(undefined, { month: "short" })}</span></div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <button className="link-btn truncate" style={{ color: "var(--text)", fontWeight: 550, maxWidth: "100%" }} onClick={() => open(i)}>{i.title}</button>
                      <div className="cluster" style={{ gap: "0.4rem" }}><span className="code">{i.code}</span><small>· Due {fmtDay(i.dueDate)}</small></div>
                    </div>
                    <PriorityBadge value={i.priority} />
                  </li>
                );
              })}</ul>}
          </div>
        </section>
      </div>
      <div style={{ marginTop: "1.25rem" }}>{children}</div>
    </>
  );
}

/* ---------- Projects ---------- */
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const range = (p) => p.startDate || p.dueDate ? `${p.startDate ? fmtDay(p.startDate, !p.dueDate) : "No start"} – ${p.dueDate ? fmtDay(p.dueDate) : "no due date"}` : "No dates set";

export function ProjectModal({ edit, close, act }) {
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const save = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    const found = {};
    if (v.name.trim().length < 2) found.name = "Enter a project name (at least 2 characters).";
    if (!edit._id && !/^[A-Za-z]{2,6}$/.test(v.key || "")) found.key = "Use 2–6 letters, for example WEB.";
    if (v.startDate && v.dueDate && v.dueDate < v.startDate) found.dueDate = "Due date can’t be before the start date.";
    setErrors(found);
    if (Object.keys(found).length) return;
    v.startDate ||= null; v.dueDate ||= null;
    setBusy(true); setFail("");
    const done = edit._id ? act(`/projects/${edit._id}`, "PATCH", v) : act("/projects", "POST", { ...v, key: v.key.toUpperCase() });
    done.then(close, (err) => { setFail(err.message); setBusy(false); });
  };
  return (
    <Modal title={edit._id ? "Edit project" : "New project"} description={edit._id ? "Update the details of this project." : "Projects group related issues under a short key."} close={close}
      footer={<><button type="button" className="btn" onClick={close}>Cancel</button><button form="project-form" className="btn primary" disabled={busy}><Busy on={busy} />{edit._id ? "Save changes" : "Create project"}</button></>}>
      <form id="project-form" noValidate onSubmit={save} className="form-grid">
        {fail && <div className="span-2"><Notice>{fail}</Notice></div>}
        <Field label="Name" id="p-name" required error={errors.name} className="span-2"><input id="p-name" name="name" className="input" defaultValue={edit.name} aria-invalid={!!errors.name} placeholder="Website redesign" autoFocus maxLength={120} /></Field>
        <Field label="Key" id="p-key" required error={errors.key} hint={edit._id ? "The key can’t be changed after creation." : "2–6 letters. Used as the issue prefix, e.g. WEB-12."}>
          <input id="p-key" name="key" className="input" defaultValue={edit.key} disabled={!!edit._id} aria-invalid={!!errors.key} placeholder="WEB" maxLength={6} style={{ textTransform: "uppercase" }} /></Field>
        <Field label="Status" id="p-status"><select id="p-status" name="status" className="select" defaultValue={edit.status || "Active"}>{["Planned", "Active", "On Hold", "Completed"].map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Priority" id="p-pri"><select id="p-pri" name="priority" className="select" defaultValue={edit.priority || "Medium"}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <span />
        <Field label="Start date" id="p-start"><input id="p-start" type="date" name="startDate" className="input" defaultValue={day(edit.startDate)} /></Field>
        <Field label="Due date" id="p-due" error={errors.dueDate}><input id="p-due" type="date" name="dueDate" className="input" defaultValue={day(edit.dueDate)} aria-invalid={!!errors.dueDate} /></Field>
        <Field label="Description" id="p-desc" className="span-2" hint="Optional. Up to 2,000 characters."><textarea id="p-desc" name="description" className="textarea" defaultValue={edit.description} maxLength={2000} placeholder="What is this project about?" /></Field>
      </form>
    </Modal>
  );
}

export function projectMenu(p, admin, act, onEdit, after) {
  if (!admin) return null;
  return [
    { label: "Edit project", icon: Pencil, onClick: () => onEdit(p) },
    { label: p.archivedAt ? "Restore project" : "Archive project", icon: p.archivedAt ? ArchiveRestore : Archive, onClick: () => act(`/projects/${p._id}`, "PATCH", { archived: !p.archivedAt }).catch(() => {}) },
    { sep: true },
    { label: "Delete project", icon: Trash2, danger: true, onClick: () => ask(`“${p.name}” and all of its issues and comments will be permanently deleted. This can’t be undone.`, () => act(`/projects/${p._id}`, "DELETE").then(() => after?.(), () => {}), { title: "Delete this project?", confirm: "Delete project" }) },
  ];
}
const ActionMenu = ({ items, name }) => items && <Menu label={`Actions for ${name}`} triggerClass="btn ghost icon sm" trigger={<Ellipsis size={18} />} items={items} />;

export function Projects({ projects, issues, members, admin, act, newSignal, clearSignal }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [view, setView] = useState("grid");
  const [edit, setEdit] = useState(null);
  useEffect(() => { if (newSignal) { if (admin) setEdit({}); clearSignal?.(); } }, [newSignal]);
  const shown = projects.filter((p) => `${p.name} ${p.key}`.toLowerCase().includes(q.toLowerCase()) && (!status || (status === "Archived" ? p.archivedAt : !p.archivedAt && p.status === status)));
  const stats = (p) => {
    const l = issues.filter((i) => i.project === p._id);
    const done = l.filter((i) => i.status === "Done").length;
    const names = [...new Set(l.map((i) => i.assignee).filter(Boolean))].map((id) => members.find((m) => m.user._id === id)?.user.name).filter(Boolean);
    return { total: l.length, done, pct: l.length ? Math.round((done / l.length) * 100) : 0, names };
  };
  const filtered = q || status;
  return (
    <>
      <PageHeader title="Projects" description="Plan work and follow progress across your workspace.">
        {admin && <button className="btn primary" onClick={() => setEdit({})}><Plus size={16} />New project</button>}
      </PageHeader>
      <div className="cluster" style={{ marginBottom: "1.25rem" }}>
        <div className="search" style={{ marginLeft: 0, maxWidth: "20rem" }}><Search size={16} /><input className="input" aria-label="Search projects" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="select inline" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{["Planned", "Active", "On Hold", "Completed", "Archived"].map((x) => <option key={x}>{x}</option>)}
        </select>
        <span className="spacer" />
        <div className="view-toggle" role="group" aria-label="View">
          <button aria-pressed={view === "grid"} aria-label="Grid view" data-tip="Grid" onClick={() => setView("grid")}><LayoutGrid size={16} /></button>
          <button aria-pressed={view === "list"} aria-label="List view" data-tip="List" onClick={() => setView("list")}><ListIcon size={16} /></button>
        </div>
      </div>
      {!shown.length ? <div className="card"><Empty icon={FolderKanban} title={filtered ? "No projects match" : "No projects yet"}>{filtered ? "Try a different search or status filter." : admin ? "Create your first project to start tracking issues." : "Ask a workspace admin to create a project."}
        {admin && !filtered && <><br /><br /><button className="btn primary" onClick={() => setEdit({})}><Plus size={16} />New project</button></>}</Empty></div>
        : view === "grid" ? <div className="project-grid">{shown.map((p) => {
          const s = stats(p);
          return (
            <article className={cx("card interactive project-card", p.archivedAt && "archived")} key={p._id}>
              <div className="cluster" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "flex-start" }}>
                <div style={{ minWidth: 0 }}>
                  <div className="cluster" style={{ gap: "0.5rem", marginBottom: "0.35rem" }}><span className="chip">{p.key}</span><StatusBadge value={p.archivedAt ? "Archived" : p.status} /></div>
                  <h3 className="truncate"><a href={"#project/" + p._id}>{p.name}</a></h3>
                </div>
                <ActionMenu items={projectMenu(p, admin, act, setEdit)} name={p.name} />
              </div>
              <p className="desc">{p.description || "No description."}</p>
              <div>
                <div className="hbar-top"><span>Progress</span><span>{s.done}/{s.total} issues · {s.pct}%</span></div>
                <div className="track"><i style={{ width: s.pct + "%" }} /></div>
              </div>
              <div className="meta-row">
                <span className="item"><Calendar size={14} />{range(p)}</span>
                <span className="cluster" style={{ gap: "0.5rem" }}><PriorityBadge value={p.priority} /><AvatarStack names={s.names} /></span>
              </div>
            </article>
          );
        })}</div>
        : <div className="card table-card"><div className="table-wrap"><table className="table">
          <thead><tr>{["Project", "Status", "Priority", "Progress", "Dates", "People", ""].map((h, i) => <th key={i} scope="col">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
          <tbody>{shown.map((p) => { const s = stats(p); return (
            <tr key={p._id} className={cx(p.archivedAt && "archived")}>
              <td className="title-cell"><div className="cluster" style={{ flexWrap: "nowrap" }}><span className="chip">{p.key}</span><a className="title-btn" style={{ color: "var(--text)" }} href={"#project/" + p._id}>{p.name}</a></div></td>
              <td><StatusBadge value={p.archivedAt ? "Archived" : p.status} /></td>
              <td><PriorityBadge value={p.priority} /></td>
              <td style={{ minWidth: "10rem" }}><div className="cluster" style={{ flexWrap: "nowrap" }}><div className="track" style={{ flex: 1 }}><i style={{ width: s.pct + "%" }} /></div><small>{s.pct}%</small></div></td>
              <td style={{ whiteSpace: "nowrap" }}><small>{range(p)}</small></td>
              <td><AvatarStack names={s.names} /></td>
              <td style={{ textAlign: "right" }}><ActionMenu items={projectMenu(p, admin, act, setEdit)} name={p.name} /></td>
            </tr>); })}</tbody>
        </table></div></div>}
      {edit && <ProjectModal edit={edit} close={() => setEdit(null)} act={act} />}
    </>
  );
}

export function ProjectDetail({ project: p, issues, members, open, admin, act, onCreate, loaded, children }) {
  const [edit, setEdit] = useState(null);
  if (!loaded) return <div className="card card-pad"><Skeleton w="40%" h="1.5rem" /><div style={{ height: 12 }} /><Skeleton /></div>;
  if (!p) return <div className="card"><Empty icon={CircleAlert} title="Project not found">It may have been deleted, or you may not have access to it.<br /><br /><a className="btn" href="#projects">Back to projects</a></Empty></div>;
  const list = issues.filter((i) => i.project === p._id);
  const today = todayStr();
  const done = list.filter((i) => i.status === "Done").length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const names = [...new Set(list.map((i) => i.assignee).filter(Boolean))].map((id) => members.find((m) => m.user._id === id)?.user.name).filter(Boolean);
  const facts = [["Progress", `${pct}%`], ["Total issues", list.length], ["In progress", list.filter((i) => i.status === "In Progress").length],
    ["Overdue", list.filter((i) => i.status !== "Done" && i.dueDate && day(i.dueDate) < today).length]];
  const items = projectMenu(p, admin, act, setEdit, () => { location.hash = "projects"; });
  return (
    <>
      <div className="card detail-head" style={{ marginBottom: "1.25rem" }}>
        <div className="cluster" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ minWidth: 0 }}>
            <div className="detail-title"><span className="chip">{p.key}</span><h1>{p.name}</h1><StatusBadge value={p.archivedAt ? "Archived" : p.status} /><PriorityBadge value={p.priority} /></div>
            <p className="muted" style={{ marginTop: "0.6rem", maxWidth: "46rem" }}>{p.description || "No description."}</p>
          </div>
          <div className="page-actions">
            {!p.archivedAt && <button className="btn primary" onClick={() => onCreate(p._id)}><Plus size={16} />New issue</button>}
            <ActionMenu items={items} name={p.name} />
          </div>
        </div>
        <div className="track" style={{ marginTop: "1.25rem" }} role="progressbar" aria-label="Project progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: pct + "%" }} /></div>
        <div className="detail-facts">
          {facts.map(([k, v]) => <div className="fact" key={k}><small>{k}</small><b>{v}</b></div>)}
          <div className="fact"><small>Schedule</small><b style={{ fontSize: "var(--fs-md)" }}>{range(p)}</b></div>
          <div className="fact"><small>People</small>{names.length ? <AvatarStack names={names} max={5} /> : <span className="muted">No assignees</span>}</div>
        </div>
      </div>
      <div className="detail-cols">
        <section className="card table-card">
          <div className="card-head"><div><h2>Issues</h2><p>{list.length} in this project</p></div></div>
          <Table items={list} members={members} open={open} empty={<Empty icon={ListIcon} title="No issues in this project">{p.archivedAt ? "This project is archived." : "Create an issue to get started."}</Empty>} />
        </section>
        {children}
      </div>
      {edit && <ProjectModal edit={edit} close={() => setEdit(null)} act={act} />}
    </>
  );
}
