import { NavLink, useLocation } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const employeeNav = [
  ["Dashboard", "/employee/dashboard", "⌂"],
  ["Profile", "/employee/profile", "○"],
  ["Attendance", "/employee/attendance", "◷"],
  ["Leave", "/employee/leave", "◇"],
  ["Payroll", "/employee/payroll", "$"],
];
const adminNav = [
  ["Dashboard", "/admin/dashboard", "⌂"],
  ["Employees", "/admin/employees", "○"],
  ["Attendance", "/admin/attendance", "◷"],
  ["Leave Requests", "/admin/leaves", "◇"],
  ["Payroll", "/admin/payroll", "$"],
];

const titleFor = (path) => path.split("/").pop().replaceAll("-", " ").replace(/^./, (letter) => letter.toUpperCase());

export default function AppShell({ children, admin = false }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const navItems = admin ? adminNav : employeeNav;
  const initials = (user?.name || "User").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="app-shell">
      <button className="mobile-menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-label="Toggle navigation">☰</button>
      <aside className={`app-sidebar ${open ? "is-open" : ""}`}>
        <div className="app-brand"><span className="app-brand-mark"><i /><i /><i /></span><strong>Dayflow</strong></div>
        <p className="sidebar-label">{admin ? "Workspace" : "My workspace"}</p>
        <nav className="app-nav" aria-label="Main navigation">
          {navItems.map(([label, to, icon]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => isActive ? "active" : ""}><span>{icon}</span>{label}</NavLink>)}
        </nav>
        <div className="sidebar-footer">
          <div className="user-summary"><span className="avatar">{initials}</span><div><strong>{user?.name || "Dayflow user"}</strong><small>{user?.role || "Employee"}</small></div></div>
          <button className="logout-button" type="button" onClick={logout}>↪ <span>Sign out</span></button>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-header"><div><p className="header-kicker">DAYFLOW / {admin ? "ADMIN" : "EMPLOYEE"}</p><h1>{titleFor(location.pathname)}</h1></div><div className="header-user"><span className="avatar">{initials}</span><span>{user?.name || "Your account"}</span></div></header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  );
}