import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { label: "Dashboard", to: "/employee/dashboard" },
  { label: "Profile", to: "/employee/profile" },
  { label: "Attendance", to: "/employee/attendance" },
  { label: "Leave", to: "/employee/leave" },
  { label: "Payroll", to: "/employee/payroll" },
];

const pageTitles = {
  "/employee/dashboard": "Employee Dashboard",
  "/employee/profile": "My Profile",
  "/employee/attendance": "My Attendance",
  "/employee/leave": "My Leave Requests",
  "/employee/payroll": "My Payroll",
};

const layoutStyles = `
  .employee-layout {
    display: flex;
    min-height: 100vh;
    background: #f8fafc;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .employee-sidebar {
    width: 250px;
    background: #1e293b;
    color: #f8fafc;
    display: flex;
    flex-direction: column;
    padding: 24px 18px;
    gap: 20px;
    box-shadow: 4px 0 20px rgba(15, 23, 42, 0.06);
  }

  .employee-brand {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 10px 18px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    font-size: 1.4rem;
    font-weight: 700;
    letter-spacing: -0.03em;
  }

  .employee-brand-mark {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: linear-gradient(135deg, #2563eb, #3b82f6);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9rem;
    font-weight: 800;
  }

  .employee-nav {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 8px;
  }

  .employee-nav-link {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 11px 14px;
    border-radius: 10px;
    color: #94a3b8;
    text-decoration: none;
    font-weight: 600;
    transition: all 0.2s ease;
  }

  .employee-nav-link:hover {
    background: rgba(148, 163, 184, 0.1);
    color: #ffffff;
  }

  .employee-nav-link.active {
    background: #2563eb;
    color: #ffffff;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  }

  .employee-sidebar-footer {
    margin-top: auto;
    padding-top: 18px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }

  .employee-user-badge {
    padding: 10px 12px;
    margin-bottom: 12px;
    background: rgba(255, 255, 255, 0.05);
    border-radius: 10px;
  }

  .employee-user-name {
    font-weight: 700;
    font-size: 0.9rem;
    color: #f1f5f9;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .employee-user-role {
    font-size: 0.75rem;
    color: #94a3b8;
    text-transform: capitalize;
  }

  .employee-logout {
    width: 100%;
    border: none;
    border-radius: 10px;
    background: rgba(239, 68, 68, 0.12);
    color: #fca5a5;
    font-weight: 700;
    padding: 10px 14px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .employee-logout:hover {
    background: rgba(239, 68, 68, 0.2);
  }

  .employee-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }

  .employee-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 28px;
    background: #ffffff;
    border-bottom: 1px solid #e2e8f0;
    position: sticky;
    top: 0;
    z-index: 5;
  }

  .employee-topbar-title {
    font-size: clamp(1.3rem, 2vw, 1.8rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #0f172a;
  }

  .employee-content {
    flex: 1;
    padding: 28px;
  }

  @media (max-width: 820px) {
    .employee-layout {
      flex-direction: column;
    }

    .employee-sidebar {
      width: 100%;
      padding: 16px;
    }

    .employee-nav {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .employee-topbar {
      padding: 16px;
    }

    .employee-content {
      padding: 16px;
    }
  }
`;

export default function EmployeeLayout({ children }) {
  const location = useLocation();
  const { user, logout } = useAuth();

  const currentTitle = pageTitles[location.pathname] || "Portal";

  const handleLogout = () => {
    if (logout) logout();
  };

  const content = children ?? <Outlet />;

  return (
    <>
      <style>{layoutStyles}</style>
      <div className="employee-layout">
        <aside className="employee-sidebar" aria-label="Employee navigation">
          <div className="employee-brand">
            <span className="employee-brand-mark">D</span>
            <span>Dayflow</span>
          </div>

          <nav className="employee-nav" aria-label="Employee main routes">
            {navItems.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  ["employee-nav-link", isActive ? "active" : ""].filter(Boolean).join(" ")
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="employee-sidebar-footer">
            {user && (
              <div className="employee-user-badge">
                <div className="employee-user-name">{user.name}</div>
                <div className="employee-user-role">{user.role || "Employee"}</div>
              </div>
            )}
            <button type="button" className="employee-logout" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </aside>

        <div className="employee-main">
          <header className="employee-topbar">
            <div className="employee-topbar-title">{currentTitle}</div>
          </header>

          <main className="employee-content">{content}</main>
        </div>
      </div>
    </>
  );
}