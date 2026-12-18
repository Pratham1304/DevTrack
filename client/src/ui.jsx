import { useEffect, useRef, useState } from "react";
import { Check, CircleAlert, CircleCheck, Eye, EyeOff, Info, LoaderCircle, Lock, Mail, User, X, TriangleAlert, Circle, Layers, FolderKanban, Users as UsersIcon, BellRing } from "lucide-react";

/* ---------- tiny helpers shared by every page ---------- */
export const cx = (...a) => a.filter(Boolean).join(" ");
export const slug = (s = "") => String(s).toLowerCase().replace(/\s+/g, "-");
export const day = (d) => d?.slice(0, 10);
const pad = (n) => String(n).padStart(2, "0");
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const fmtDay = (d, withYear = true) => {
  if (!d) return "";
  const x = new Date(day(d) + "T00:00:00");
  return x.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(withYear && { year: "numeric" }) });
};
export const when = (d) => new Date(d).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
export const ago = (d) => {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const emit = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));
export const toast = (message, bad) => emit("toast", { message, bad, id: Math.random() });
/** Opens the confirmation dialog. `opts`: { title, confirm, tone } */
export const ask = (message, action, opts = {}) => emit("ask", { message, action, ...opts });

/* ---------- brand ---------- */
export function BrandMark({ size = 32 }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs><linearGradient id="bm" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop stopColor="#6366f1" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
      <rect width="32" height="32" rx="9" fill="url(#bm)" />
      <path d="M9 16.5l4.2 4.2L23 11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export const Brand = ({ href = "#dashboard" }) => <a className="brand" href={href}><BrandMark /><span className="brand-text">DevTrack</span></a>;

/* ---------- people ---------- */
const PALETTE = ["#4f46e5", "#7c3aed", "#0e7490", "#047857", "#b45309", "#be185d", "#1d4ed8", "#c2410c", "#0f766e", "#6d28d9"];
export const hue = (s = "") => PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
const initials = (n = "") => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("") || "?";
export const Avatar = ({ name, size = "", title }) => (
  <span className={cx("avatar", size)} style={{ background: hue(name) }} title={title ?? name} aria-hidden={title === "" ? "true" : undefined}>{initials(name)}</span>
);
export function AvatarStack({ names, max = 4 }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  if (!names.length) return null;
  return <span className="avatars">{shown.map((n) => <Avatar key={n} name={n} size="sm" />)}{extra > 0 && <span className="avatar sm more" title={`${extra} more`}>+{extra}</span>}</span>;
}

/* ---------- badges ---------- */
export const StatusBadge = ({ value }) => <span className={cx("badge", "s-" + slug(value))}><span className="dot" />{value === "Todo" ? "To Do" : value}</span>;
export const PriorityBadge = ({ value }) => <span className={cx("badge", "p-" + slug(value))}>{value}</span>;
export const RoleBadge = ({ value }) => <span className={cx("badge", "r-" + slug(value))} style={{ textTransform: "capitalize" }}>{value}</span>;

/* ---------- layout helpers ---------- */
export const PageHeader = ({ title, description, children }) => (
  <div className="page-head">
    <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {children && <div className="page-actions">{children}</div>}
  </div>
);
export const Empty = ({ icon: Icon = Layers, title, children, compact }) => (
  <div className={cx("empty", compact && "compact")}>
    <div className="icon-tile"><Icon size={22} /></div>
    {title && <h3>{title}</h3>}
    {children && <p>{children}</p>}
  </div>
);
export const Skeleton = ({ w = "100%", h = "0.9rem", r }) => <span className="skeleton" style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />;
export const Notice = ({ children, tone = "error", icon: Icon = CircleAlert }) => <div role={tone === "error" ? "alert" : "status"} className={cx("notice", tone === "info" && "info")}><Icon size={16} /><span>{children}</span></div>;
export const Busy = ({ on }) => (on ? <LoaderCircle size={16} className="spin" aria-hidden="true" /> : null);

/* ---------- form field wrapper ---------- */
export function Field({ label, id, required, hint, error, children, className, reserve }) {
  return (
    <div className={cx("field", className)}>
      {label && <label htmlFor={id}>{label}{required && <span className="req" aria-hidden="true">*</span>}</label>}
      {children}
      {error ? <span className="field-msg" id={id + "-err"} role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : reserve ? <span className="field-msg" aria-hidden="true" /> : null}
    </div>
  );
}
export function PasswordInput({ id, name, value, onChange, invalid, autoComplete, placeholder, disabled, lead = true, describedBy }) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-wrap">
      {lead && <Lock size={16} className="lead" aria-hidden="true" />}
      <input id={id} name={name} className={cx("input", "has-trail", lead && "has-lead")} type={show ? "text" : "password"} value={value} onChange={onChange}
        aria-invalid={invalid || undefined} aria-describedby={describedBy} autoComplete={autoComplete} placeholder={placeholder} disabled={disabled} />
      <button type="button" className="btn ghost icon sm trail" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

/* ---------- dropdown menu ---------- */
export function Menu({ trigger, items, align = "right", up, label, triggerClass = "btn", triggerProps = {}, className }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const panel = useRef(null);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector(".menu-item")?.focus();
    const down = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    const key = (e) => {
      if (e.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const els = [...panel.current.querySelectorAll(".menu-item")];
        const i = els.indexOf(document.activeElement);
        els[(i + (e.key === "ArrowDown" ? 1 : -1) + els.length) % els.length]?.focus();
      }
    };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div className={cx("menu-root", className)} ref={root}>
      <button type="button" className={triggerClass} aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} {...triggerProps}>{trigger}</button>
      {open && (
        <div className={cx("menu-panel", align, up && "up")} role="menu" ref={panel}>
          {items.map((it, i) => {
            if (it.sep) return <div key={i} className="menu-sep" role="separator" />;
            if (it.heading) return <div key={i} className="menu-label">{it.heading}</div>;
            if (it.node) return <div key={i}>{it.node}</div>;
            const Icon = it.icon;
            const props = { role: "menuitem", className: cx("menu-item", it.danger && "danger"), onClick: () => { setOpen(false); it.onClick?.(); } };
            const body = <>{Icon && <Icon size={16} />}<span className="truncate">{it.label}</span>{it.checked && <Check size={16} className="check" />}</>;
            return it.href ? <a key={i} href={it.href} {...props}>{body}</a> : <button key={i} type="button" {...props}>{body}</button>;
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- toasts + confirmation dialog ---------- */
export function Overlays() {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  useEffect(() => {
    const add = ({ detail }) => {
      setToasts((t) => [...t.slice(-2), detail]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== detail.id)), detail.bad ? 6000 : 4000);
    };
    const open = (e) => setQuestion(e.detail);
    addEventListener("toast", add);
    addEventListener("ask", open);
    return () => { removeEventListener("toast", add); removeEventListener("ask", open); };
  }, []);
  return (
    <>
      {question && (
        <dialog className="modal sm" ref={(d) => d && !d.open && d.showModal()} onClose={() => setQuestion(null)} aria-labelledby="ask-title"
          onClick={(e) => e.target === e.currentTarget && setQuestion(null)}>
          <div className="modal-body" style={{ display: "flex", gap: "1rem" }}>
            <div className="confirm-icon"><TriangleAlert size={20} /></div>
            <div>
              <h2 id="ask-title" style={{ fontSize: "var(--fs-lg)" }}>{question.title || "Are you sure?"}</h2>
              <p className="muted" style={{ marginTop: 4 }}>{question.message}</p>
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn" autoFocus onClick={() => setQuestion(null)}>Cancel</button>
            <button className="btn danger" onClick={() => { setQuestion(null); question.action(); }}>{question.confirm || "Confirm"}</button>
          </div>
        </dialog>
      )}
      <div className="toasts" aria-live="polite" aria-atomic="false">
        {toasts.map((t) => (
          <div key={t.id} className={cx("toast", t.bad && "bad")} role={t.bad ? "alert" : "status"}>
            {t.bad ? <CircleAlert size={18} className="kind" /> : <CircleCheck size={18} className="kind" />}
            <span>{t.message}</span>
            <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X size={14} /></button>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- authentication ---------- */
const YEAR = new Date().getFullYear();
const FEATURES = [
  [FolderKanban, "Plan and ship with clarity", "Projects, issues and a drag-and-drop board in one place."],
  [UsersIcon, "Built for teams", "Workspaces with owner, admin and member roles."],
  [BellRing, "Always in the loop", "Activity history and notifications on every change."],
];
export function AuthShell({ signup, notice, children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-hero" aria-hidden="false">
        <Brand href="#" />
        <div>
          <h2>Track every project from first idea to done.</h2>
          <p className="lead">DevTrack keeps your team’s projects, issues and deadlines in one calm, focused workspace.</p>
          <ul className="auth-points">{FEATURES.map(([Icon, t, d]) => <li key={t}><span className="ico"><Icon size={16} /></span><div><strong>{t}</strong><span>{d}</span></div></li>)}</ul>
        </div>
        <div className="auth-foot">© {YEAR} DevTrack</div>
      </aside>
      <main className="auth-panel">
        <div className="auth-card">
          <Brand href="#" />
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p className="sub">{signup ? "Start organising your team’s work in minutes." : "Log in to continue to your workspace."}</p>
          {notice && <div style={{ marginBottom: "1rem" }}><Notice tone="info" icon={Info}>{notice}</Notice></div>}
          {children}
        </div>
      </main>
    </div>
  );
}

export function AuthForm({ signup, submit, onSwitch }) {
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const clear = (k) => () => setErrors((e) => (e[k] || e.form ? { ...e, [k]: "", form: "" } : e));
  const rules = [["At least 8 characters", pw.length >= 8], ["No more than 72 characters", pw.length > 0 && pw.length <= 72]];

  const send = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const v = { name: (f.get("name") || "").trim(), email: (f.get("email") || "").trim(), password: pw };
    const found = {};
    if (signup && (v.name.length < 2 || v.name.length > 80)) found.name = "Enter your name (2–80 characters).";
    if (!/^\S+@\S+\.\S+$/.test(v.email)) found.email = "Enter a valid email address.";
    if (!pw) found.password = signup ? "Choose a password." : "Enter your password.";
    else if (pw.length < 8 || pw.length > 72) found.password = "Password must be 8–72 characters.";
    if (signup && !found.password && confirm !== pw) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) { e.target.querySelector("[aria-invalid=true]")?.focus(); return; }
    setBusy(true);
    try {
      await submit(signup ? v : { email: v.email, password: v.password });
    } catch (err) {
      setBusy(false);
      if (err.field) setErrors({ [err.field]: err.message });
      else { setErrors({ form: err.message }); toast(err.message, true); }
    }
  };

  return (
    <form noValidate onSubmit={send} className="form-stack">
      {signup && (
        <Field reserve label="Full name" id="name" required error={errors.name}>
          <div className="input-wrap"><User size={16} className="lead" aria-hidden="true" />
            <input id="name" name="name" className="input has-lead" aria-invalid={!!errors.name} onChange={clear("name")} autoComplete="name" placeholder="Ada Lovelace" disabled={busy} /></div>
        </Field>
      )}
      <Field reserve label="Email" id="email" required error={errors.email}>
        <div className="input-wrap"><Mail size={16} className="lead" aria-hidden="true" />
          <input id="email" name="email" type="email" className="input has-lead" aria-invalid={!!errors.email} onChange={clear("email")} autoComplete="email" placeholder="you@company.com" disabled={busy} /></div>
      </Field>
      <Field reserve label="Password" id="password" required error={errors.password}>
        <PasswordInput id="password" name="password" value={pw} onChange={(e) => { setPw(e.target.value); clear("password")(); }} invalid={!!errors.password}
          autoComplete={signup ? "new-password" : "current-password"} placeholder={signup ? "Create a password" : "Your password"} disabled={busy} />
        {signup && <ul className="reqs" aria-label="Password requirements">{rules.map(([t, ok]) => <li key={t} className={ok ? "ok" : ""}>{ok ? <Check size={12} /> : <Circle size={12} />}{t}</li>)}</ul>}
      </Field>
      {signup && (
        <Field reserve label="Confirm password" id="confirm" required error={errors.confirm}>
          <PasswordInput id="confirm" name="confirm" value={confirm} onChange={(e) => { setConfirm(e.target.value); clear("confirm")(); }} invalid={!!errors.confirm} autoComplete="new-password" placeholder="Repeat your password" disabled={busy} />
        </Field>
      )}
      <div>
        <button className="btn primary lg block" disabled={busy}><Busy on={busy} />{busy ? (signup ? "Creating account…" : "Logging in…") : signup ? "Create account" : "Log in"}</button>
        <p className="field-msg" role="alert" style={{ textAlign: "center", marginTop: "0.5rem" }}>{errors.form}</p>
      </div>
      <p className="auth-switch">{signup ? "Already have an account? " : "New to DevTrack? "}
        <button type="button" className="link-btn" onClick={onSwitch}>{signup ? "Log in" : "Create an account"}</button></p>
    </form>
  );
}
