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
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .attendance-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .attendance-title {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .attendance-subtitle {
    margin: 0;
    color: #6b7280;
    font-size: 1rem;
  }

  .attendance-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    align-items: center;
    justify-content: space-between;
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 16px;
    padding: 16px 18px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .filter-group {
    display: flex;
    flex: 1 1 180px;
    gap: 12px;
  }

  .filter-select,
  .date-input {
    width: 100%;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    background: #ffffff;
    padding: 10px 12px;
    color: #111827;
    font-size: 0.95rem;
    outline: none;
  }

  .filter-select:focus,
  .date-input:focus {
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
  }

  .table-panel {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 18px;
    padding: 18px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    min-width: 680px;
  }

  th,
  td {
    text-align: left;
    padding: 12px 10px;
    border-bottom: 1px solid #e5e7eb;
    font-size: 0.95rem;
    vertical-align: middle;
  }

  th {
    background: #f9fafb;
    color: #374151;
    font-weight: 700;
  }

  .employee-name {
    font-weight: 700;
    color: #111827;
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    border: 1px solid transparent;
    white-space: nowrap;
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

  .pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid #e5e7eb;
  }

  .btn-secondary {
    background: #f3f4f6;
    color: #374151;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    padding: 8px 16px;
    font-weight: 700;
    cursor: pointer;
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

export default function AdminAttendance() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = { page, limit: 15 };
      if (selectedDate) params.date = selectedDate;

      const data = await attendanceService.getAllAttendance(params);
      let fetchedRecords = data.records || [];

      if (statusFilter !== "all") {
        fetchedRecords = fetchedRecords.filter((r) => r.status === statusFilter);
      }

      setRecords(fetchedRecords);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to load org attendance logs.");
    } finally {
      setLoading(false);
    }
  }, [selectedDate, statusFilter, page]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  return (
    <div className="attendance-page">
      <style>{attendanceStyles}</style>

      <header className="attendance-header">
        <h1 className="attendance-title">Master Attendance Directory</h1>
        <p className="attendance-subtitle">Monitor organization-wide daily check-ins and time logs.</p>
      </header>

      <section className="attendance-toolbar">
        <div className="filter-group">
          <input
            type="date"
            className="date-input"
            value={selectedDate}
            onChange={(e) => { setSelectedDate(e.target.value); setPage(1); }}
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="half_day">Half Day</option>
            <option value="absent">Absent</option>
            <option value="leave">Leave</option>
          </select>
        </div>

        {selectedDate && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setSelectedDate(""); setPage(1); }}
          >
            Clear Date Filter
          </button>
        )}
      </section>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      <section className="table-panel">
        {loading ? (
          <p>Loading attendance logs...</p>
        ) : records.length === 0 ? (
          <p>No attendance records match the current filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => {
                  const empName = typeof rec.user === "object" && rec.user ? rec.user.name : "Employee";
                  const empId = typeof rec.user === "object" && rec.user ? rec.user.employeeId || "-" : "-";
                  const dept = typeof rec.user === "object" && rec.user ? rec.user.department || "-" : "-";

                  return (
                    <tr key={rec.id}>
                      <td className="employee-name">{empName}</td>
                      <td>{empId}</td>
                      <td>{dept}</td>
                      <td>{formatDate(rec.date)}</td>
                      <td>{formatTime(rec.checkIn)}</td>
                      <td>{formatTime(rec.checkOut)}</td>
                      <td>
                        <span className={statusStyles[rec.status] || "status-badge present"}>
                          {statusLabels[rec.status] || rec.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="pagination">
              <span>Page {page} of {totalPages}</span>
              <div>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  style={{ marginRight: 8 }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}