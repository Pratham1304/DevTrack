import { useCallback, useEffect, useState } from "react";
import { Activity as ActivityIcon, Bell, BellOff, CheckCheck, Check, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { Avatar, Busy, Empty, Notice, PageHeader, Skeleton, ago, ask, cx, when } from "./ui";

function useData(api, path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api(path).then((d) => (setData(d), setError(""))).catch((e) => setError(e.message)), [path]);
  useEffect(() => { load(); }, [load]);
  return [data, load, error];
}

const Timeline = ({ items }) => (
  <ul className="timeline">{items.map((a) => (
    <li key={a._id}>
      <Avatar name={a.actor?.name || "?"} size="sm" />
      <div style={{ minWidth: 0 }}>
        <p><b>{a.actor?.name || "Someone"}</b> {a.message}</p>
        <small title={when(a.createdAt)}>{ago(a.createdAt)}</small>
      </div>
    </li>
  ))}</ul>
);

/* ---------- Comments + history inside the issue modal ---------- */
export function Discussion({ api, run, ws, issue, me }) {
  const path = `/workspaces/${ws}/issues/${issue._id}/comments`;
  const [comments, load, error] = useData(api, path);
  const [history, reload] = useData(api, `/workspaces/${ws}/activity?issue=${issue._id}`);
  const [editing, setEditing] = useState(null);
  const [tab, setTab] = useState("comments");
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const change = (p, method, body) => run(api(p, method, body)).then(() => { setEditing(null); load(); reload(); });
  const submit = (p, method) => (e) => {
    e.preventDefault();
    const f = e.target;
    const text = f.text.value.trim();
    if (!text) return;
    setBusy(true); setFail("");
    change(p, method, { text }).then(() => f.reset(), (x) => setFail(x.message)).finally(() => setBusy(false));
  };
  return (
    <div>
      <div className="tabs" role="tablist" aria-label="Issue discussion">
        <button role="tab" id="tab-c" aria-controls="panel-c" aria-selected={tab === "comments"} className="tab" onClick={() => setTab("comments")}><MessageSquare size={16} />Comments{comments && <span className="badge">{comments.length}</span>}</button>
        <button role="tab" id="tab-h" aria-controls="panel-h" aria-selected={tab === "history"} className="tab" onClick={() => setTab("history")}><ActivityIcon size={16} />Activity{history && <span className="badge">{history.length}</span>}</button>
      </div>
      {tab === "comments" ? (
        <div role="tabpanel" id="panel-c" aria-labelledby="tab-c">
          {error && <Notice>{error}</Notice>}
          {!comments && !error && <Skeleton h="3rem" />}
          {comments?.length === 0 && <Empty compact icon={MessageSquare} title="No comments yet">Start the conversation below.</Empty>}
          {comments?.map((c) => (
            <div className="comment" key={c._id}>
              <Avatar name={c.author?.name || "?"} />
              <div className="comment-body">
                <div className="comment-meta"><b>{c.author?.name || "Unknown"}</b><small title={when(c.createdAt)}>{ago(c.createdAt)}</small></div>
                {editing === c._id
                  ? <form onSubmit={submit(`${path}/${c._id}`, "PATCH")} style={{ marginTop: 6 }} className="form-stack">
                    <textarea name="text" className="textarea" style={{ minHeight: "4.5rem" }} defaultValue={c.text} required maxLength={2000} aria-label="Edit comment" autoFocus />
                    <div className="cluster"><button className="btn primary sm" disabled={busy}><Busy on={busy} />Save</button><button type="button" className="btn sm" onClick={() => setEditing(null)}>Cancel</button></div>
                  </form>
                  : <p className="comment-text">{c.text}</p>}
                {c.author?._id === me?.id && editing !== c._id && (
                  <div className="comment-actions">
                    <button className="btn ghost sm" onClick={() => setEditing(c._id)}><Pencil size={14} />Edit</button>
                    <button className="btn ghost sm danger-text" onClick={() => ask("This comment will be permanently deleted.", () => change(`${path}/${c._id}`, "DELETE"), { title: "Delete comment?", confirm: "Delete comment" })}><Trash2 size={14} />Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div className="composer">
            <Avatar name={me?.name} />
            <form onSubmit={submit(path, "POST")}>
              {fail && <div style={{ alignSelf: "stretch" }}><Notice>{fail}</Notice></div>}
              <textarea name="text" className="textarea" style={{ minHeight: "4.5rem" }} placeholder="Write a comment…" aria-label="Add a comment" maxLength={2000} />
              <button className="btn primary" disabled={busy}><Busy on={busy} />Comment</button>
            </form>
          </div>
        </div>
      ) : (
        <div role="tabpanel" id="panel-h" aria-labelledby="tab-h">
          {!history ? <Skeleton h="3rem" /> : history.length ? <Timeline items={history} /> : <Empty compact icon={ActivityIcon} title="No activity yet" />}
        </div>
      )}
    </div>
  );
}

/* ---------- Recent activity card ---------- */
export function Feed({ api, ws, ids }) {
  const [items] = useData(api, `/workspaces/${ws}/activity`);
  const shown = items && (ids ? items.filter((a) => ids.includes(a.issue)) : items);
  return (
    <section className="card" aria-labelledby="h-act">
      <div className="card-head"><div><h2 id="h-act">Recent activity</h2><p>Latest changes in {ids ? "this project" : "your workspace"}</p></div></div>
      <div className="card-body">
        {!shown ? <Skeleton h="6rem" /> : shown.length ? <Timeline items={shown.slice(0, 8)} /> : <Empty compact icon={ActivityIcon} title="No activity yet">Changes to issues and projects will appear here.</Empty>}
      </div>
    </section>
  );
}

/* ---------- Notifications page ---------- */
export function Notifications({ api, go }) {
  const [data, load, error] = useData(api, "/notifications");
  useEffect(() => { const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const read = (path) => api(path, "PATCH").then(() => { dispatchEvent(new Event("notifs")); return load(); }, () => {});
  return (
    <>
      <PageHeader title="Notifications" description={data ? (data.unread ? `You have ${data.unread} unread ${data.unread === 1 ? "notification" : "notifications"}.` : "You’re all caught up.") : "Updates on issues you follow."}>
        <button className="btn" disabled={!data?.unread} onClick={() => read("/notifications/read-all")}><CheckCheck size={16} />Mark all as read</button>
      </PageHeader>
      {error && <Notice>{error}</Notice>}
      <div className="card" style={{ overflow: "hidden" }}>
        {!data && !error && <div className="card-body"><Skeleton h="3rem" /></div>}
        {data?.items.length === 0 && <Empty icon={BellOff} title="No notifications yet">When someone assigns you an issue or changes one you’re involved in, you’ll see it here.</Empty>}
        {data?.items.map((n) => (
          <div key={n._id} className={cx("notif", n.readAt ? "read" : "unread")}>
            <span className="ico"><Bell size={16} /></span>
            <div className="notif-main">
              {go && n.issue ? <button className="msg" onClick={() => go(n)}>{n.message}</button> : <span className="msg">{n.message}</span>}
              <div><small title={when(n.createdAt)}>{ago(n.createdAt)}</small></div>
            </div>
            {!n.readAt && <button className="btn ghost sm" aria-label="Mark as read" onClick={() => read(`/notifications/${n._id}/read`)}><Check size={14} />Mark read</button>}
          </div>
        ))}
      </div>
    </>
  );
}
