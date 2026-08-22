import { useMemo, useState } from "react";

const mockAttendanceRecords = [
  {
    id: "ATD-101",
    employee: "Aisha Patel",
    date: "2026-08-22",
    checkIn: "09:00 AM",
    checkOut: "06:00 PM",
    status: "Present",
  },
  {
    id: "ATD-102",
    employee: "Daniel Kim",
    date: "2026-08-22",
    checkIn: "—",
    checkOut: "—",
    status: "Absent",
  },
  {
    id: "ATD-103",
    employee: "Priya Shah",
    date: "2026-08-22",
    checkIn: "09:15 AM",
    checkOut: "02:30 PM",
    status: "Half-day",
  },
  {
    id: "ATD-104",
    employee: "Marcus Lewis",
    date: "2026-08-22",
    checkIn: "—",
    checkOut: "—",
    status: "Leave",
  },
  {
    id: "ATD-105",
    employee: "Sophia Nguyen",
    date: "2026-08-21",
    checkIn: "08:55 AM",
    checkOut: "05:50 PM",
    status: "Present",
  },
  {
    id: "ATD-106",
    employee: "Liam Nguyen",
    date: "2026-08-21",
    checkIn: "—",
    checkOut: "—",
    status: "Absent",
  },
];

const statusOptions = ["All", "Present", "Absent", "Half-day", "Leave"];

const statusStyles = {
  Present: "status-badge present",
  Absent: "status-badge absent",
  "Half-day": "status-badge half-day",
  Leave: "status-badge leave",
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
    flex: 1 1 200px;
    min-width: 180px;
    gap: 12px;
  }

  .search-input,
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

  .search-input:focus,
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
    padding: 6px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    border: 1px solid transparent;
    white-space: nowrap;
  }

  .status-badge.present {
    background: #ecfdf5;
    color: #047857;
    border-color: #6ee7b7;
  }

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

  .details-panel {
    background: #ffffff;
    border: 1px solid #e5e7eb;
    border-radius: 18px;
    padding: 20px 18px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .details-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
  }

  .details-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 800;
    color: #111827;
  }

  .details-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .detail-item {
    background: #f9fafb;
    border: 1px solid #e5e7eb;
    border-radius: 12px;
    padding: 12px 14px;
  }

  .detail-label {
    display: block;
    margin-bottom: 4px;
    color: #6b7280;
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .detail-value {
    margin: 0;
    color: #111827;
    font-weight: 600;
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

  @media (max-width: 760px) {
    .attendance-toolbar {
      flex-direction: column;
      align-items: stretch;
    }

    .filter-group {
      flex-direction: column;
    }

    .details-grid {
      grid-template-columns: 1fr;
    }
  }
`;

export default function AdminAttendance() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRecord, setSelectedRecord] = useState(mockAttendanceRecords[0]);
  const [isLoading] = useState(false);
  const [isError] = useState(false);

  const filteredRecords = useMemo(() => {
    return mockAttendanceRecords.filter((record) => {
      const matchesSearch =
        record.employee.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.date.includes(searchTerm) ||
        record.status.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDate = !selectedDate || record.date === selectedDate;
      const matchesStatus = statusFilter === "All" || record.status === statusFilter;

      return matchesSearch && matchesDate && matchesStatus;
    });
  }, [searchTerm, selectedDate, statusFilter]);

  const selectedRecordData =
    selectedRecord && filteredRecords.some((record) => record.id === selectedRecord.id)
      ? selectedRecord
      : filteredRecords[0] || null;

  if (isLoading) {
    return (
      <div className="attendance-page">
        <style>{attendanceStyles}</style>
        <div className="state-box loading">Loading attendance records...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="attendance-page">
        <style>{attendanceStyles}</style>
        <div className="state-box error">Unable to load attendance records right now.</div>
      </div>
    );
  }

  return (
    <div className="attendance-page">
      <style>{attendanceStyles}</style>

      <header className="attendance-header">
        <h1 className="attendance-title">Attendance</h1>
        <p className="attendance-subtitle">View and monitor employee attendance records.</p>
      </header>

      <section className="attendance-toolbar" aria-label="Attendance filters">
        <div className="filter-group">
          <input
            type="date"
            className="date-input"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
            aria-label="Filter attendance by date"
          />
        </div>

        <div className="filter-group">
          <input
            type="text"
            className="search-input"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search employee or status..."
            aria-label="Search attendance records"
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter attendance by status"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="table-panel" aria-labelledby="attendance-table-heading">
        <h2 id="attendance-table-heading" style={{ margin: "0 0 16px", fontSize: "1.2rem" }}>
          Attendance Records
        </h2>

        {filteredRecords.length === 0 ? (
          <div className="state-box empty">No attendance records match the current filters.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => (
                  <tr key={record.id}>
                    <td className="employee-name">{record.employee}</td>
                    <td>{record.date}</td>
                    <td>{record.checkIn}</td>
                    <td>{record.checkOut}</td>
                    <td>
                      <span className={statusStyles[record.status] || "status-badge present"}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRecordData && (
        <section className="details-panel" aria-live="polite">
          <div className="details-header">
            <h2 className="details-title">Attendance Details</h2>
            <span className={statusStyles[selectedRecordData.status] || "status-badge present"}>
              {selectedRecordData.status}
            </span>
          </div>

          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Employee</span>
              <p className="detail-value">{selectedRecordData.employee}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Date</span>
              <p className="detail-value">{selectedRecordData.date}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Check In</span>
              <p className="detail-value">{selectedRecordData.checkIn}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Check Out</span>
              <p className="detail-value">{selectedRecordData.checkOut}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Status</span>
              <p className="detail-value">{selectedRecordData.status}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}