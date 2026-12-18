import { useState } from "react";
import { Calendar, Columns3, Search } from "lucide-react";
import { Avatar, Empty, PageHeader, PriorityBadge, cx, day, fmtDay, slug, todayStr } from "./ui";

const STATUS_DOT = { Backlog: "#94a3b8", Todo: "#38bdf8", "In Progress": "#f59e0b", "In Review": "#8b5cf6", Done: "#22c55e" };

export default function Board({ statuses, issues, members, open, move, q, setQ }) {
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const today = todayStr();
  const total = issues.length;
  return (
    <>
      <PageHeader title="Board" description="Drag cards between columns to update their status.">
        <div className="search" style={{ margin: 0, width: "16rem" }}><Search size={16} /><input className="input" aria-label="Filter board" placeholder="Filter board" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </PageHeader>
      {!total && !q ? <div className="card"><Empty icon={Columns3} title="Nothing on the board yet">Issues from your active projects appear here as cards.</Empty></div> :
      <div className="board">{statuses.map((s) => {
        const list = issues.filter((i) => i.status === s && `${i.code} ${i.title}`.toLowerCase().includes(q.toLowerCase()));
        return (
          <section key={s} className={cx("column", over === s && "over")} aria-label={`${s} column`}
            onDragOver={(e) => { e.preventDefault(); setOver(s); }}
            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }}
            onDrop={(e) => {
              setOver(null); setDrag(null);
              const id = e.dataTransfer.getData("id");
              if (id && issues.find((i) => i._id === id)?.status !== s) move(id, s);
            }}>
            <div className="column-head"><span className="dot" style={{ background: STATUS_DOT[s] }} /><h2>{s === "Todo" ? "To Do" : s}</h2><span className="count">{list.length}</span></div>
            {list.map((i) => {
              const who = members.find((m) => m.user._id === i.assignee)?.user.name;
              const late = i.dueDate && i.status !== "Done" && day(i.dueDate) < today;
              return (
                <article className={cx("card kcard", "pri-" + slug(i.priority), drag === i._id && "dragging")} key={i._id} draggable
                  onDragStart={(e) => { e.dataTransfer.setData("id", i._id); e.dataTransfer.effectAllowed = "move"; setDrag(i._id); }} onDragEnd={() => { setDrag(null); setOver(null); }}>
                  <div className="kcard-top"><span className="code">{i.code}</span><PriorityBadge value={i.priority} /></div>
                  <button className="title-btn" onClick={() => open(i)}>{i.title}</button>
                  <div className="kcard-foot">
                    <span className="cluster" style={{ gap: "0.5rem" }}>
                      <span className="badge type">{i.type}</span>
                      {i.dueDate && <small className={cx("cluster", late && "overdue")} style={{ gap: 4, flexWrap: "nowrap", color: late ? undefined : "var(--muted)" }}><Calendar size={13} />{fmtDay(i.dueDate, false)}</small>}
                    </span>
                    {who ? <Avatar name={who} size="sm" /> : <span className="muted" style={{ fontSize: "var(--fs-xs)" }}>Unassigned</span>}
                  </div>
                  <select className="select sm" aria-label={`Status of ${i.code}`} value={i.status} onChange={(e) => move(i._id, e.target.value)}>{statuses.map((x) => <option key={x} value={x}>{x === "Todo" ? "To Do" : x}</option>)}</select>
                </article>
              );
            })}
            {!list.length && <div className="col-empty">{q ? "No matching issues" : "No issues"}</div>}
          </section>
        );
      })}</div>}
    </>
  );
}
