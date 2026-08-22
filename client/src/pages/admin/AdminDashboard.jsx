import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import * as userService from "../../services/userService";
import * as attendanceService from "../../services/attendanceService";
import * as leaveService from "../../services/leaveService";

const statusStyles = {
  approved: "status-badge approved",
  rejected: "status-badge rejected",
  pending: "status-badge pending",
};

const dashboardStyles = `
  .admin-dashboard {
    display: flex;
    flex-direction: column;
    gap: 24px;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .admin-dashboard-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .admin-dashboard-title {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .admin-dashboard-subtitle {
    margin: 0;
    color: #6b7280;
    font-size: 1rem;
  }

  .summary-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 18px;
  }

  .summary-card {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 16px;
    padding: 20px 18px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .summary-label {
    margin: 0 0 10px;
    color: #6b7280;
    font-size: 0.88rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .summary-value {
    margin: 0;
    font-size: 2.2rem;
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .panel {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 18px;
    padding: 20px 18px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;
  }

  .panel-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 800;
    color: #111827;
  }

  .panel-link {
    font-size: 0.88rem;
    font-weight: 700;
    color: #2563eb;
    text-decoration: none;
  }

  .panel-link:hover {
    text-decoration: underline;
  }

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    min-width: 620px;
  }

  th,
  td {
    text-align: left;
    padding: 12px 10px;
    border-bottom: 1px solid #e5e7eb;
    font-size: 0.95rem;
  }

  th {
    background: #f9fafb;
    color: #374151;
    font-weight: 700;
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
  }

  .status-badge.pending { background: #fdf3dc; color: #b9790a; }
  .status-badge.approved { background: #e6f6ec; color: #1e9e5a; }
  .status-badge.rejected { background: #fbeaea; color: #d64545; }

  .btn-action {
    border: none;
    border-radius: 8px;
    padding: 6px 12px;
    font-weight: 700;
    cursor: pointer;
    font-size: 0.85rem;
    margin-right: 6px;
  }

  .btn-approve { background: #dcfce7; color: #166534; }
  .btn-reject { background: #fee2e2; color: #991b1b; }
  .btn-approve:hover, .btn-reject:hover { opacity: 0.9; }

  .alert-success {
    padding: 12px 16px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 10px;
    color: #15803d;
    font-weight: 600;
  }
`;

const formatDate = (isoString) => {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    pendingLeaves: 0,
  });
  const [pendingQueue, setPendingQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];

      const [usersData, attendanceData, pendingLeavesData] = await Promise.all([
        userService.getUsers({ limit: 1 }),
        attendanceService.getAllAttendance({ date: todayStr }).catch(() => ({ total: 0 })),
        leaveService.getAllLeaveRequests({ status: "pending" }),
      ]);

      setStats({
        totalEmployees: usersData.totalCount || 0,
        presentToday: attendanceData.total || 0,
        pendingLeaves: pendingLeavesData.total || 0,
      });

      setPendingQueue(pendingLeavesData.leaves || []);
    } catch {
      // silent fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickApprove = async (id) => {
    try {
      await leaveService.approveLeaveRequest(id, "Quick approved from dashboard");
      setSuccessMsg("Leave request approved & attendance synced!");
      loadDashboard();
    } catch {
      // handled
    }
  };

  const handleQuickReject = async (id) => {
    const comment = window.prompt("Enter rejection reason:");
    if (!comment) return;
    try {
      await leaveService.rejectLeaveRequest(id, comment);
      setSuccessMsg("Leave request rejected.");
      loadDashboard();
    } catch {
      // handled
    }
  };

  return (
    <div className="admin-dashboard">
      <style>{dashboardStyles}</style>

      <header className="admin-dashboard-header">
        <h1 className="admin-dashboard-title">HR Control Dashboard</h1>
        <p className="admin-dashboard-subtitle">Real-time overview of organization operations and queues.</p>
      </header>

      {successMsg && <div className="alert-success">{successMsg}</div>}

      {/* Stats Strip */}
      <section className="summary-grid">
        <article className="summary-card">
          <p className="summary-label">Total Headcount</p>
          <p className="summary-value" style={{ color: "#2563eb" }}>{stats.totalEmployees}</p>
        </article>
        <article className="summary-card">
          <p className="summary-label">Present Today</p>
          <p className="summary-value" style={{ color: "#16a34a" }}>{stats.presentToday}</p>
        </article>
        <article className="summary-card">
          <p className="summary-label">Pending Leave Queue</p>
          <p className="summary-value" style={{ color: "#d97706" }}>{stats.pendingLeaves}</p>
        </article>
      </section>

      {/* Pending Leave Approvals Queue */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Pending Leave Approvals</h2>
          <Link to="/admin/leaves" className="panel-link">Manage Full Queue →</Link>
        </div>

        {loading ? (
          <p>Loading pending queue...</p>
        ) : pendingQueue.length === 0 ? (
          <p style={{ color: "#64748b" }}>All leave applications processed! Queue is empty.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Reason</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingQueue.slice(0, 5).map((item) => {
                  const empName = typeof item.user === "object" && item.user ? item.user.name : "Employee";

                  return (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 700 }}>{empName}</td>
                      <td style={{ textTransform: "capitalize" }}>{item.type}</td>
                      <td>{formatDate(item.startDate)} - {formatDate(item.endDate)}</td>
                      <td>{item.reason}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-action btn-approve"
                          onClick={() => handleQuickApprove(item.id)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-action btn-reject"
                          onClick={() => handleQuickReject(item.id)}
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}