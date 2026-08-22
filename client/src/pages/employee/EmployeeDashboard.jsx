import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import * as attendanceService from "../../services/attendanceService";
import * as leaveService from "../../services/leaveService";
import * as payrollService from "../../services/payrollService";

const dashboardStyles = `
  .dashboard-page {
    display: flex;
    flex-direction: column;
    gap: 24px;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .welcome-banner {
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    color: #ffffff;
    border-radius: 20px;
    padding: 28px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.08);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
  }

  .welcome-text h1 {
    margin: 0 0 6px;
    font-size: 1.8rem;
    font-weight: 800;
    letter-spacing: -0.03em;
  }

  .welcome-text p {
    margin: 0;
    color: #94a3b8;
    font-size: 1rem;
  }

  .dashboard-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 20px;
  }

  .card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 22px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .card-title {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 800;
    color: #0f172a;
  }

  .card-link {
    font-size: 0.88rem;
    font-weight: 700;
    color: #2563eb;
    text-decoration: none;
  }

  .card-link:hover {
    text-decoration: underline;
  }

  .stat-highlight {
    font-size: 2rem;
    font-weight: 800;
    color: #0f172a;
    margin: 6px 0;
  }

  .sub-detail {
    font-size: 0.9rem;
    color: #64748b;
  }

  .btn-checkin {
    margin-top: 14px;
    padding: 10px 18px;
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    cursor: pointer;
    width: fit-content;
  }

  .btn-checkout {
    margin-top: 14px;
    padding: 10px 18px;
    background: #d97706;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    cursor: pointer;
    width: fit-content;
  }

  .status-badge {
    display: inline-flex;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: capitalize;
  }

  .status-badge.approved { background: #e6f6ec; color: #1e9e5a; }
  .status-badge.pending { background: #fdf3dc; color: #b9790a; }
  .status-badge.rejected { background: #fbeaea; color: #d64545; }
`;

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount || 0);
};

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [attData, leaveData, payData] = await Promise.all([
          attendanceService.getAttendanceRecords(),
          leaveService.getLeaveRequests(),
          payrollService.getMyPayroll().catch(() => []),
        ]);
        if (isMounted) {
          setAttendance(attData || []);
          setLeaves(leaveData || []);
          setPayroll(payData?.[0] || null);
        }
      } catch {
        // silent fallback for initial load
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const todayStr = new Date().toISOString().split("T")[0];
  const todayRecord = attendance.find((rec) => {
    if (!rec.date) return false;
    return new Date(rec.date).toISOString().split("T")[0] === todayStr;
  });

  const recentLeave = leaves[0];

  const handleCheckIn = async () => {
    setActionSubmitting(true);
    try {
      await attendanceService.checkIn();
      const updated = await attendanceService.getAttendanceRecords();
      setAttendance(updated);
    } catch {
      // handled
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setActionSubmitting(true);
    try {
      await attendanceService.checkOut();
      const updated = await attendanceService.getAttendanceRecords();
      setAttendance(updated);
    } catch {
      // handled
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <div className="dashboard-page">
      <style>{dashboardStyles}</style>

      {/* Banner */}
      <section className="welcome-banner">
        <div className="welcome-text">
          <h1>Welcome back, {user?.name || "Employee"}!</h1>
          <p>
            {user?.designation || "Team Member"} • {user?.department || "General"}
          </p>
        </div>
        <Link to="/employee/profile" className="card-link" style={{ color: "#38bdf8" }}>
          View Profile →
        </Link>
      </section>

      {/* Dashboard Cards Grid */}
      <section className="dashboard-grid">
        {/* Attendance Summary */}
        <article className="card">
          <div>
            <div className="card-header">
              <h2 className="card-title">Daily Attendance</h2>
              <Link to="/employee/attendance" className="card-link">View Logs</Link>
            </div>
            {todayRecord ? (
              todayRecord.checkOut ? (
                <>
                  <div className="stat-highlight" style={{ color: "#16a34a" }}>Checked Out</div>
                  <p className="sub-detail">Done for today ✓</p>
                </>
              ) : (
                <>
                  <div className="stat-highlight" style={{ color: "#d97706" }}>Checked In</div>
                  <p className="sub-detail">Active session</p>
                  <button type="button" className="btn-checkout" onClick={handleCheckOut} disabled={actionSubmitting}>
                    {actionSubmitting ? "Updating..." : "Check Out"}
                  </button>
                </>
              )
            ) : (
              <>
                <div className="stat-highlight" style={{ color: "#64748b" }}>Not Checked In</div>
                <p className="sub-detail">Start your day</p>
                <button type="button" className="btn-checkin" onClick={handleCheckIn} disabled={actionSubmitting}>
                  {actionSubmitting ? "Updating..." : "Check In"}
                </button>
              </>
            )}
          </div>
        </article>

        {/* Leave Summary */}
        <article className="card">
          <div>
            <div className="card-header">
              <h2 className="card-title">Leave Status</h2>
              <Link to="/employee/leave" className="card-link">Apply Leave</Link>
            </div>
            {recentLeave ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
                  <span className={`status-badge ${recentLeave.status}`}>{recentLeave.status}</span>
                  <span style={{ fontWeight: 700, textTransform: "capitalize" }}>{recentLeave.type}</span>
                </div>
                <p className="sub-detail" style={{ marginTop: 10 }}>
                  {new Date(recentLeave.startDate).toLocaleDateString()} - {new Date(recentLeave.endDate).toLocaleDateString()}
                </p>
              </>
            ) : (
              <p className="sub-detail" style={{ marginTop: 12 }}>No active leave applications.</p>
            )}
          </div>
        </article>

        {/* Payroll Summary */}
        <article className="card">
          <div>
            <div className="card-header">
              <h2 className="card-title">Payroll</h2>
              <Link to="/employee/payroll" className="card-link">Full Payslip</Link>
            </div>
            {payroll ? (
              <>
                <div className="stat-highlight" style={{ color: "#2563eb" }}>
                  {formatCurrency(payroll.netPay)}
                </div>
                <p className="sub-detail">Pay period: {payroll.month}</p>
              </>
            ) : (
              <p className="sub-detail" style={{ marginTop: 12 }}>No payslips generated yet.</p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}