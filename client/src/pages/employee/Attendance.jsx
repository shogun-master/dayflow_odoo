import { useState, useEffect, useCallback } from "react";
import * as attendanceService from "../../services/attendanceService";

const statusStyles = {
  present: "status-badge present",
  absent: "status-badge absent",
  half_day: "status-badge half-day",
  leave: "status-badge leave",
};

const statusLabels = {
  present: "Present",
  absent: "Absent",
  half_day: "Half Day",
  leave: "Leave",
};

const attendanceStyles = `
  .attendance-page {
    display: flex;
    flex-direction: column;
    gap: 22px;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .action-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 24px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
  }

  .action-info h2 {
    margin: 0 0 4px;
    font-size: 1.3rem;
    font-weight: 800;
  }

  .action-info p {
    margin: 0;
    color: #64748b;
    font-size: 0.95rem;
  }

  .action-controls {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .btn-action {
    padding: 12px 24px;
    border: none;
    border-radius: 12px;
    font-weight: 700;
    font-size: 1rem;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .btn-checkin {
    background: #2563eb;
    color: #ffffff;
  }

  .btn-checkin:hover:not(:disabled) {
    background: #1d4ed8;
  }

  .btn-checkout {
    background: #d97706;
    color: #ffffff;
  }

  .btn-checkout:hover:not(:disabled) {
    background: #b45309;
  }

  .btn-completed {
    background: #f0fdf4;
    color: #15803d;
    border: 1px solid #bbf7d0;
    cursor: default;
  }

  .btn-action:disabled {
    opacity: 0.65;
  }

  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
  }

  .view-toggle {
    display: flex;
    background: #e2e8f0;
    border-radius: 10px;
    padding: 3px;
  }

  .toggle-btn {
    padding: 6px 16px;
    border: none;
    border-radius: 8px;
    background: transparent;
    font-size: 0.88rem;
    font-weight: 700;
    color: #475569;
    cursor: pointer;
  }

  .toggle-btn.active {
    background: #ffffff;
    color: #0f172a;
    box-shadow: 0 2px 4px rgba(0,0,0,0.06);
  }

  .table-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 20px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    min-width: 640px;
  }

  th, td {
    padding: 12px 14px;
    text-align: left;
    border-bottom: 1px solid #f1f5f9;
    font-size: 0.95rem;
  }

  th {
    background: #f8fafc;
    color: #475569;
    font-weight: 700;
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: capitalize;
  }

  .status-badge.present {
    background: #e6f6ec;
    color: #1e9e5a;
  }

  .status-badge.absent {
    background: #fbeaea;
    color: #d64545;
  }

  .status-badge.half-day {
    background: #fdf3dc;
    color: #b9790a;
  }

  .status-badge.leave {
    background: #efecfb;
    color: #6b5ce0;
  }

  .alert-error {
    padding: 12px 16px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 10px;
    color: #b91c1c;
    font-weight: 600;
  }

  .alert-success {
    padding: 12px 16px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 10px;
    color: #15803d;
    font-weight: 600;
  }
`;

const formatTime = (isoString) => {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDate = (isoString) => {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const calculateDuration = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return "-";
  const diffMs = new Date(checkOut) - new Date(checkIn);
  if (diffMs <= 0) return "-";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m`;
};

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = {};
      if (viewMode === "weekly") params.view = "weekly";
      const data = await attendanceService.getAttendanceRecords(params);
      setRecords(data || []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to load attendance history.");
    } finally {
      setLoading(false);
    }
  }, [viewMode]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // Find today's record
  const todayDateStr = new Date().toISOString().split("T")[0];
  const todayRecord = records.find((rec) => {
    if (!rec.date) return false;
    const recDateStr = new Date(rec.date).toISOString().split("T")[0];
    return recDateStr === todayDateStr;
  });

  const handleCheckIn = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      await attendanceService.checkIn();
      setSuccessMsg("Successfully checked in!");
      fetchRecords();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Check-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async () => {
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      await attendanceService.checkOut();
      setSuccessMsg("Successfully checked out!");
      fetchRecords();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Check-out failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="attendance-page">
      <style>{attendanceStyles}</style>

      {/* Check-In / Check-Out Action Header */}
      <section className="action-card">
        <div className="action-info">
          <h2>Daily Attendance Log</h2>
          <p>
            Today: {formatDate(new Date())}
            {todayRecord?.checkIn && ` • Checked in at ${formatTime(todayRecord.checkIn)}`}
            {todayRecord?.checkOut && ` • Checked out at ${formatTime(todayRecord.checkOut)}`}
          </p>
        </div>

        <div className="action-controls">
          {!todayRecord ? (
            <button
              type="button"
              className="btn-action btn-checkin"
              onClick={handleCheckIn}
              disabled={submitting}
            >
              {submitting ? "Processing..." : "Check In"}
            </button>
          ) : !todayRecord.checkOut ? (
            <button
              type="button"
              className="btn-action btn-checkout"
              onClick={handleCheckOut}
              disabled={submitting}
            >
              {submitting ? "Processing..." : "Check Out"}
            </button>
          ) : (
            <button type="button" className="btn-action btn-completed" disabled>
              Done for Today ✓
            </button>
          )}
        </div>
      </section>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      {/* View Toggle & History */}
      <section className="toolbar">
        <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Attendance Logs</h3>
        <div className="view-toggle">
          <button
            type="button"
            className={`toggle-btn ${viewMode === "all" ? "active" : ""}`}
            onClick={() => setViewMode("all")}
          >
            All History
          </button>
          <button
            type="button"
            className={`toggle-btn ${viewMode === "weekly" ? "active" : ""}`}
            onClick={() => setViewMode("weekly")}
          >
            Past 7 Days
          </button>
        </div>
      </section>

      <section className="table-card">
        {loading ? (
          <p>Loading records...</p>
        ) : records.length === 0 ? (
          <p>No attendance records found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr key={rec.id}>
                    <td>{formatDate(rec.date)}</td>
                    <td>{formatTime(rec.checkIn)}</td>
                    <td>{formatTime(rec.checkOut)}</td>
                    <td>{calculateDuration(rec.checkIn, rec.checkOut)}</td>
                    <td>
                      <span className={statusStyles[rec.status] || "status-badge present"}>
                        {statusLabels[rec.status] || rec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}