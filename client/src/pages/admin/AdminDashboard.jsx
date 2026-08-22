const summaryStats = [
  { label: "Total Employees", value: 25 },
  { label: "Present Today", value: 20 },
  { label: "On Leave", value: 3 },
  { label: "Pending Leave Requests", value: 2 },
];

const recentLeaveRequests = [
  {
    name: "Aisha Patel",
    type: "Sick Leave",
    startDate: "2026-08-20",
    endDate: "2026-08-22",
    status: "Pending",
  },
  {
    name: "Daniel Kim",
    type: "Annual Leave",
    startDate: "2026-08-24",
    endDate: "2026-08-27",
    status: "Approved",
  },
  {
    name: "Priya Shah",
    type: "Personal Leave",
    startDate: "2026-08-21",
    endDate: "2026-08-21",
    status: "Rejected",
  },
];

const todayAttendance = [
  { name: "John Carter", checkIn: "09:00 AM", checkOut: "06:00 PM", status: "Present" },
  { name: "Liam Nguyen", checkIn: "09:30 AM", checkOut: "—", status: "Absent" },
  { name: "Emma Wilson", checkIn: "09:15 AM", checkOut: "02:30 PM", status: "Half-day" },
  { name: "Noah Brown", checkIn: "—", checkOut: "—", status: "Leave" },
];

const statusStyles = {
  Pending: "status-badge pending",
  Approved: "status-badge approved",
  Rejected: "status-badge rejected",
  Present: "status-badge present",
  Absent: "status-badge absent",
  "Half-day": "status-badge half-day",
  Leave: "status-badge leave",
};

const dashboardStyles = `
  .admin-dashboard {
    display: flex;
    flex-direction: column;
    gap: 28px;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .admin-dashboard-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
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
    grid-template-columns: repeat(4, minmax(0, 1fr));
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
    margin: 0 0 14px;
    color: #6b7280;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .summary-value {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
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
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    border: 1px solid transparent;
    white-space: nowrap;
  }

  .status-badge.pending,
  .status-badge.approved,
  .status-badge.rejected,
  .status-badge.present,
  .status-badge.absent,
  .status-badge.half-day,
  .status-badge.leave {
    text-transform: capitalize;
  }

  .status-badge.pending {
    background: #fff7ed;
    color: #c2410c;
    border-color: #fdba74;
  }

  .status-badge.approved,
  .status-badge.present {
    background: #ecfdf5;
    color: #047857;
    border-color: #6ee7b7;
  }

  .status-badge.rejected,
  .status-badge.absent {
    background: #fef2f2;
    color: #b91c1c;
    border-color: #fca5a5;
  }

  .status-badge.half-day {
    background: #eff6ff;
    color: #1d4ed8;
    border-color: #93c5fd;
  }

  .status-badge.leave {
    background: #f5f3ff;
    color: #6d28d9;
    border-color: #c4b5fd;
  }

  .state-box {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 140px;
    padding: 20px 16px;
    border-radius: 14px;
    background: linear-gradient(180deg, #f9fafb 0%, #f3f4f6 100%);
    border: 1px dashed #d1d5db;
    color: #6b7280;
    font-weight: 600;
    text-align: center;
    line-height: 1.5;
  }

  .state-box.loading {
    color: #475569;
  }

  .state-box.error {
    background: linear-gradient(180deg, #fff7ed 0%, #fffbeb 100%);
    border-color: #fdba74;
    color: #9a4d00;
  }

  @media (max-width: 900px) {
    .summary-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 640px) {
    .summary-grid {
      grid-template-columns: 1fr;
    }

    .panel {
      padding: 16px 12px;
    }
  }
`;

export default function AdminDashboard() {
  const isLoading = false;
  const isError = false;

  if (isLoading) {
    return (
      <div className="admin-dashboard">
        <style>{dashboardStyles}</style>
        <div className="state-box loading">Loading dashboard data...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="admin-dashboard">
        <style>{dashboardStyles}</style>
        <div className="state-box error">Unable to load dashboard data right now.</div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <style>{dashboardStyles}</style>

      <header className="admin-dashboard-header">
        <h1 className="admin-dashboard-title">Admin Dashboard</h1>
        <p className="admin-dashboard-subtitle">Overview of your organization&apos;s workforce.</p>
      </header>

      <section className="summary-grid" aria-label="Admin summary statistics">
        {summaryStats.map((card) => (
          <article key={card.label} className="summary-card">
            <p className="summary-label">{card.label}</p>
            <p className="summary-value">{card.value}</p>
          </article>
        ))}
      </section>

      <section className="panel" aria-labelledby="recent-leave-requests-title">
        <div className="panel-header">
          <h2 id="recent-leave-requests-title" className="panel-title">
            Recent Leave Requests
          </h2>
        </div>

        {recentLeaveRequests.length === 0 ? (
          <div className="state-box empty">No leave requests found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee name</th>
                  <th>Leave type</th>
                  <th>Start date</th>
                  <th>End date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentLeaveRequests.map((request) => (
                  <tr key={`${request.name}-${request.startDate}`}>
                    <td>{request.name}</td>
                    <td>{request.type}</td>
                    <td>{request.startDate}</td>
                    <td>{request.endDate}</td>
                    <td>
                      <span className={statusStyles[request.status] || "status-badge pending"}>
                        {request.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="today-attendance-title">
        <div className="panel-header">
          <h2 id="today-attendance-title" className="panel-title">
            Today&apos;s Attendance
          </h2>
        </div>

        {todayAttendance.length === 0 ? (
          <div className="state-box empty">No attendance records available for today.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee name</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {todayAttendance.map((entry) => (
                  <tr key={`${entry.name}-${entry.checkIn}`}>
                    <td>{entry.name}</td>
                    <td>{entry.checkIn}</td>
                    <td>{entry.checkOut}</td>
                    <td>
                      <span className={statusStyles[entry.status] || "status-badge present"}>
                        {entry.status}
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