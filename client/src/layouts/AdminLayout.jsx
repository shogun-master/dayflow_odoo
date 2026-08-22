import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { label: "Dashboard", to: "/admin/dashboard" },
  { label: "Employees", to: "/admin/employees" },
  { label: "Attendance", to: "/admin/attendance" },
  { label: "Leave Requests", to: "/admin/leaves" },
  { label: "Payroll", to: "/admin/payroll" },
];

const pageTitles = {
  "/admin/dashboard": "Dashboard",
  "/admin/employees": "Employees",
  "/admin/attendance": "Attendance",
  "/admin/leaves": "Leave Requests",
  "/admin/payroll": "Payroll",
};

const layoutStyles = `
  .admin-layout {
    display: flex;
    min-height: 100vh;
    background: #f3f4f6;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .admin-sidebar {
    width: 260px;
    background: #111827;
    color: #f9fafb;
    display: flex;
    flex-direction: column;
    padding: 24px 18px;
    gap: 20px;
    box-shadow: 4px 0 20px rgba(17, 24, 39, 0.08);
  }

  .admin-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px 18px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: -0.04em;
  }

  .admin-brand-mark {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: linear-gradient(135deg, #2563eb, #60a5fa);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
    font-weight: 800;
  }

  .admin-nav {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
  }

  .admin-nav-link {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 12px 14px;
    border-radius: 12px;
    color: #d1d5db;
    text-decoration: none;
    font-weight: 600;
    transition: all 0.2s ease;
  }

  .admin-nav-link:hover {
    background: rgba(148, 163, 184, 0.12);
    color: #ffffff;
  }

  .admin-nav-link.active {
    background: rgba(59, 130, 246, 0.18);
    color: #f8fbff;
    box-shadow: inset 0 0 0 1px rgba(147, 197, 253, 0.25);
  }

  .admin-sidebar-footer {
    margin-top: auto;
    padding-top: 18px;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
  }

  .admin-logout {
    width: 100%;
    border: none;
    border-radius: 12px;
    background: rgba(239, 68, 68, 0.12);
    color: #fecaca;
    font-weight: 700;
    padding: 12px 14px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .admin-logout:hover {
    background: rgba(239, 68, 68, 0.18);
  }

  .admin-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .admin-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 22px 28px;
    background: rgba(255, 255, 255, 0.75);
    border-bottom: 1px solid #e5e7eb;
    backdrop-filter: blur(8px);
    position: sticky;
    top: 0;
    z-index: 5;
  }

  .admin-topbar-title {
    font-size: clamp(1.4rem, 2vw, 2rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .admin-topbar-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .admin-topbar-button {
    border: 1px solid #d1d5db;
    background: #ffffff;
    color: #111827;
    border-radius: 10px;
    padding: 10px 14px;
    font-weight: 700;
    cursor: pointer;
  }

  .admin-content {
    flex: 1;
    padding: 28px;
  }

  @media (max-width: 820px) {
    .admin-layout {
      flex-direction: column;
    }

    .admin-sidebar {
      width: 100%;
      padding: 18px 16px 16px;
    }

    .admin-nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .admin-topbar {
      padding: 18px 16px;
      flex-wrap: wrap;
      gap: 12px;
    }

    .admin-content {
      padding: 18px 16px 26px;
    }
  }
`;

export default function AdminLayout({ children }) {
  const location = useLocation();
  const { logout } = useAuth ? useAuth() : {};

  const currentTitle = pageTitles[location.pathname] || "Admin";

  const handleLogout = () => {
    if (typeof logout === "function") {
      logout();
      return;
    }

    console.log("Logout requested");
  };

  const content = children ?? <Outlet />;

  return (
    <>
      <style>{layoutStyles}</style>
      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Admin sidebar navigation">
          <div className="admin-brand" aria-label="Dayflow branding">
            <span className="admin-brand-mark">D</span>
            <span>Dayflow</span>
          </div>

          <nav className="admin-nav" aria-label="Admin navigation">
            {navItems.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  ["admin-nav-link", isActive ? "active" : ""].filter(Boolean).join(" ")
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="admin-sidebar-footer">
            <button type="button" className="admin-logout" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <div className="admin-topbar-title">{currentTitle}</div>
            <div className="admin-topbar-actions">
              <button type="button" className="admin-topbar-button" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </header>

          <main className="admin-content">{content}</main>
        </div>
      </div>
    </>
  );
}