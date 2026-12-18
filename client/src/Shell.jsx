import { useEffect, useRef } from "react";
import { Bell, ChevronDown, ChevronRight, ChevronsUpDown, Columns3, FolderKanban, LayoutDashboard, List, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings as Cog, UserCheck, Users, X, FolderPlus, SquarePlus } from "lucide-react";
import { Avatar, Brand, Menu, cx, hue } from "./ui";

export const PAGES = [
  ["dashboard", "Dashboard", LayoutDashboard], ["mine", "My Issues", UserCheck], ["projects", "Projects", FolderKanban], ["board", "Board", Columns3],
  ["issues", "All Issues", List], ["notifications", "Notifications", Bell], ["team", "Team", Users], ["settings", "Settings", Cog],
];
const MAIN = ["dashboard", "mine", "projects", "board", "issues"];

export function Sidebar({ view, spaces, space, setWs, role, me, projects, unread, collapsed, toggle, closeNav, logout }) {
  const link = ([id, label, Icon]) => (
    <a key={id} href={"#" + id} className={cx("nav-link", view === id && "active")} title={collapsed ? label : undefined} aria-current={view === id ? "page" : undefined} onClick={closeNav}>
      <Icon size={18} /><span className="label">{label}</span>
      {id === "notifications" && unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread > 99 ? "99+" : unread}</span>}
    </a>
  );
  const recent = projects.slice(0, 5);
  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="sidebar-top">
        <Brand />
        <button className="btn ghost icon sm collapse-btn" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} data-tip={collapsed ? "Expand" : "Collapse"} onClick={toggle}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
        <button className="btn ghost icon sm menu-toggle" aria-label="Close menu" onClick={closeNav}><X size={18} /></button>
      </div>
      <Menu align="left" label="Switch workspace" triggerClass="ws-trigger" className="ws-menu"
        trigger={<><span className="ws-tile" style={{ background: space ? hue(space.name) : undefined }}>{space?.name?.[0]?.toUpperCase() || "?"}</span>
          <span className="ws-meta"><strong className="truncate">{space?.name || "No workspace"}</strong><small>{role || "Workspace"}</small></span><ChevronsUpDown size={14} className="ws-chevron" style={{ color: "var(--muted)" }} /></>}
        items={[{ heading: "Workspaces" }, ...spaces.map((x) => ({ label: x.name, checked: x._id === space?._id, onClick: () => setWs(x._id) })), { sep: true }, { label: "New workspace", icon: Plus, href: "#settings", onClick: closeNav }]} />
      <nav className="nav" aria-label="Main">
        {PAGES.filter(([id]) => MAIN.includes(id)).map(link)}
        <div className="nav-label"><span>Workspace</span></div>
        {PAGES.filter(([id]) => !MAIN.includes(id)).map(link)}
        {recent.length > 0 && <>
          <div className="nav-label"><span>Recent projects</span></div>
          {recent.map((p) => (
            <a key={p._id} href={"#project/" + p._id} className={cx("nav-link", view === "project/" + p._id && "active")} title={collapsed ? p.name : undefined} onClick={closeNav}>
              <span className="proj-dot" style={{ background: hue(p.name) }} /><span className="label truncate">{p.name}</span>
            </a>
          ))}
        </>}
      </nav>
      <div className="sidebar-foot">
        <a className="person" href="#settings" onClick={closeNav} title="Profile and settings"><Avatar name={me?.name} /><span className="who"><strong className="truncate">{me?.name}</strong><small className="truncate">{me?.email}</small></span></a>
        <button className="btn ghost icon sm" aria-label="Log out" data-tip="Log out" onClick={logout}><LogOut size={16} /></button>
      </div>
    </aside>
  );
}

export function Topbar({ crumbs, openNav, ws, admin, onIssue, onProject, unread, me, logout, onSearch, searchRef }) {
  const inputRef = useRef(null);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.querySelector("dialog[open]")) { e.preventDefault(); (searchRef || inputRef).current?.focus(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  return (
    <header className="topbar">
      <button className="btn ghost icon menu-toggle" aria-label="Open menu" onClick={openNav}><MenuIcon size={20} /></button>
      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: "contents" }}>
            {i > 0 && <ChevronRight size={14} />}
            {c.href ? <a href={c.href} className={cx(i === 0 && "hide-sm", "truncate")}>{c.label}</a> : <span className={cx("current truncate")} aria-current="page">{c.label}</span>}
          </span>
        ))}
      </nav>
      <form className="search search-form" role="search" onSubmit={(e) => { e.preventDefault(); onSearch(e.target.q.value.trim()); }}>
        <Search size={16} />
        <input ref={searchRef || inputRef} name="q" className="input" aria-label="Search issues" placeholder="Search issues…" autoComplete="off" maxLength={100} />
        <kbd aria-hidden="true">/</kbd>
      </form>
      <a className="btn ghost icon search-link" href="#issues" aria-label="Search issues"><Search size={18} /></a>
      {ws && (
        <Menu label="Create" triggerClass="btn primary hide-sm" trigger={<><Plus size={16} /><span className="btn-label">Create</span><ChevronDown size={14} /></>}
          items={[{ label: "New issue", icon: SquarePlus, onClick: onIssue }, ...(admin ? [{ label: "New project", icon: FolderPlus, onClick: onProject }] : [])]} />
      )}
      <a className="btn ghost icon bell" href="#notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} data-tip="Notifications">
        <Bell size={18} />{unread > 0 && <span className="pip" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </a>
      <Menu label="Account menu" triggerClass="btn ghost icon" triggerProps={{ style: { borderRadius: "50%" } }} trigger={<Avatar name={me?.name} title="" />}
        items={[
          { node: <div className="menu-head"><Avatar name={me?.name} size="lg" /><span className="who"><strong className="truncate">{me?.name}</strong><small className="truncate">{me?.email}</small></span></div> },
          { sep: true },
          { label: "Settings", icon: Cog, href: "#settings" },
          { label: "Team", icon: Users, href: "#team" },
          { sep: true },
          { label: "Log out", icon: LogOut, onClick: logout, danger: true },
        ]} />
    </header>
  );
}
