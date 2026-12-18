import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ListFilter, Search, X } from "lucide-react";
import { Table } from "./Views";
import { Empty, Notice, Skeleton, PageHeader } from "./ui";
const start = { q: "", status: "", priority: "", type: "", assignee: "", project: "", sort: "createdAt", order: "desc", limit: "10" };

export default function IssueList({ api, ws, members, projects, version, open, initial = "" }) {
  const [filters, setFilters] = useState({ ...start, q: initial });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const set = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setPage(1); };
  const filtered = ["q", "status", "priority", "type", "assignee", "project"].some((k) => filters[k] !== "");

  useEffect(() => {
    let stale = false;
    const params = new URLSearchParams(Object.entries({ ...filters, page }).filter(([, v]) => v !== ""));
    api(`/workspaces/${ws}/issues/search?${params}`)
      .then((d) => {
        if (stale) return;
        setData(d); setError("");
        if (page > 1 && page > d.totalPages) setPage(Math.max(1, d.totalPages));
      })
      .catch((e) => !stale && setError(e.message));
    return () => { stale = true; };
  }, [filters, page, version]);

  const select = (key, label, options, aria) => (
    <select className="select" aria-label={aria || label} value={filters[key]} onChange={set(key)}>
      {label && !aria && <option value="">{label}</option>}
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
  const same = (list) => list.map((x) => [x, x]);

  return (
    <>
      <PageHeader title="All issues" description="Search, filter and sort every issue in the workspace." />
      <div className="card table-card">
        <form className="toolbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <div className="search"><Search size={16} /><input className="input" aria-label="Search by title or ID" placeholder="Search title or ID" value={filters.q} onChange={set("q")} maxLength="100" /></div>
          {select("status", "Any status", [["Backlog", "Backlog"], ["Todo", "To Do"], ["In Progress", "In Progress"], ["In Review", "In Review"], ["Done", "Done"]])}
          {select("priority", "Any priority", same(["Low", "Medium", "High", "Critical"]))}
          {select("type", "Any type", same(["Task", "Bug", "Feature", "Improvement"]))}
          {select("assignee", "Any assignee", [["none", "Unassigned"], ...members.map((m) => [m.user._id, m.user.name])])}
          {select("project", "Any project", projects.map((p) => [p._id, p.name]))}
          {filtered && <button type="button" className="btn ghost" onClick={() => { setFilters({ ...start, sort: filters.sort, order: filters.order, limit: filters.limit }); setPage(1); }}><X size={16} />Clear</button>}
          <span className="spacer" />
          {select("sort", "", [["createdAt", "Sort: Created"], ["dueDate", "Sort: Due date"], ["priority", "Sort: Priority"]], "Sort by")}
          {select("order", "", [["desc", "Descending"], ["asc", "Ascending"]], "Sort order")}
        </form>
        {error && <div style={{ padding: "1rem" }}><Notice>{error}</Notice></div>}
        {!data && !error && <div style={{ padding: "1rem", display: "grid", gap: ".75rem" }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} h="1.6rem" />)}</div>}
        {data?.total === 0 && <Empty icon={ListFilter} title="No issues match">{filtered ? "Try changing or clearing your filters." : "Create an issue to see it here."}</Empty>}
        {data?.total > 0 && <Table items={data.items} members={members} open={open} />}
        {data && <div className="pager">
          <span>{data.total} {data.total === 1 ? "issue" : "issues"} · Page {data.page} of {Math.max(1, data.totalPages)}</span>
          <div className="cluster">
            <label className="cluster" style={{ gap: ".4rem" }}>Per page {select("limit", "", same(["10", "25", "50"]), "Issues per page")}</label>
            <button className="btn sm" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={14} />Previous</button>
            <button className="btn sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next<ChevronRight size={14} /></button>
          </div>
        </div>}
      </div>
    </>
  );
}
