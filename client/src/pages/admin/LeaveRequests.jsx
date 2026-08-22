import { useMemo, useState } from "react";

const mockLeaveRequests = [
  {
    id: "LR-1001",
    employee: "Aisha Patel",
    type: "Paid Leave",
    startDate: "2026-08-20",
    endDate: "2026-08-22",
    duration: 3,
    reason: "Family trip and personal time off.",
    status: "Pending",
    adminComment: "",
  },
  {
    id: "LR-1002",
    employee: "Daniel Kim",
    type: "Sick Leave",
    startDate: "2026-08-18",
    endDate: "2026-08-19",
    duration: 2,
    reason: "Medical appointment and recovery.",
    status: "Approved",
    adminComment: "Approved after review.",
  },
  {
    id: "LR-1003",
    employee: "Priya Shah",
    type: "Unpaid Leave",
    startDate: "2026-08-25",
    endDate: "2026-08-29",
    duration: 5,
    reason: "Personal leave for relocation support.",
    status: "Rejected",
    adminComment: "Requested dates conflict with critical delivery deadline.",
  },
  {
    id: "LR-1004",
    employee: "Marcus Lewis",
    type: "Paid Leave",
    startDate: "2026-08-27",
    endDate: "2026-08-28",
    duration: 2,
    reason: "Planned vacation leave.",
    status: "Pending",
    adminComment: "",
  },
  {
    id: "LR-1005",
    employee: "Sophia Nguyen",
    type: "Sick Leave",
    startDate: "2026-08-15",
    endDate: "2026-08-16",
    duration: 2,
    reason: "Short illness and recovery period.",
    status: "Approved",
    adminComment: "Medical note received.",
  },
];

const statusOptions = ["All", "Pending", "Approved", "Rejected"];
const typeOptions = ["All", "Paid Leave", "Sick Leave", "Unpaid Leave"];

const statusStyles = {
  Pending: "status-badge pending",
  Approved: "status-badge approved",
  Rejected: "status-badge rejected",
};

const leaveStyles = `
  .leave-page {
    display: flex;
    flex-direction: column;
    gap: 22px;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .leave-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .leave-title {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .leave-subtitle {
    margin: 0;
    color: #6b7280;
    font-size: 1rem;
  }

  .leave-toolbar {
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
    min-width: 160px;
    gap: 12px;
  }

  .search-input,
  .filter-select,
  .comment-input {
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
  .comment-input:focus {
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
  }

  .table-panel,
  .details-panel {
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
    min-width: 860px;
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

  .status-badge.pending {
    background: #fff7ed;
    color: #c2410c;
    border-color: #fdba74;
  }

  .status-badge.approved {
    background: #ecfdf5;
    color: #047857;
    border-color: #6ee7b7;
  }

  .status-badge.rejected {
    background: #fef2f2;
    color: #b91c1c;
    border-color: #fca5a5;
  }

  .detail-action-group {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 10px;
  }

  .action-button,
  .approve-button,
  .reject-button {
    border: none;
    border-radius: 10px;
    padding: 9px 14px;
    font-weight: 700;
    cursor: pointer;
    transition: opacity 0.2s ease;
  }

  .action-button {
    background: #eff6ff;
    color: #1d4ed8;
  }

  .approve-button {
    background: #dcfce7;
    color: #166534;
  }

  .reject-button {
    background: #fee2e2;
    color: #991b1b;
  }

  .action-button:hover,
  .approve-button:hover,
  .reject-button:hover {
    opacity: 0.92;
  }

  .action-button:disabled,
  .approve-button:disabled,
  .reject-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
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

  .comment-box {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .comment-input {
    min-height: 90px;
    resize: vertical;
  }

  .status-message {
    margin-top: 12px;
    color: #374151;
    font-size: 0.9rem;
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
    .leave-toolbar {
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

export default function LeaveRequests() {
  const [leaveRequests, setLeaveRequests] = useState(mockLeaveRequests);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedLeaveId, setSelectedLeaveId] = useState(mockLeaveRequests[0]?.id || null);
  const [adminComment, setAdminComment] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [actionStatus, setActionStatus] = useState("");
  const [isLoading] = useState(false);
  const [isError] = useState(false);

  const filteredRequests = useMemo(() => {
    return leaveRequests.filter((request) => {
      const matchesSearch =
        request.employee.toLowerCase().includes(searchTerm.toLowerCase()) ||
        request.reason.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "All" || request.status === statusFilter;
      const matchesType = typeFilter === "All" || request.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [leaveRequests, searchTerm, statusFilter, typeFilter]);

  const selectedRequest =
    filteredRequests.find((request) => request.id === selectedLeaveId) || filteredRequests[0] || null;

  const handleApprove = (requestId) => {
    if (actionLoadingId) return;

    setActionLoadingId(requestId);
    setActionStatus("Approving request...");

    setTimeout(() => {
      setLeaveRequests((currentRequests) =>
        currentRequests.map((request) =>
          request.id === requestId
            ? {
                ...request,
                status: "Approved",
                adminComment: request.adminComment || "Approved by HR.",
              }
            : request
        )
      );
      setActionLoadingId(null);
      setActionStatus("Request approved successfully.");
    }, 500);
  };

  const handleReject = (requestId) => {
    if (actionLoadingId) return;

    const commentValue = adminComment.trim();

    setActionLoadingId(requestId);
    setActionStatus("Rejecting request...");

    setTimeout(() => {
      setLeaveRequests((currentRequests) =>
        currentRequests.map((request) =>
          request.id === requestId
            ? {
                ...request,
                status: "Rejected",
                adminComment: commentValue || "Rejected by HR.",
              }
            : request
        )
      );
      setActionLoadingId(null);
      setActionStatus("Request rejected successfully.");
    }, 500);
  };

  if (isLoading) {
    return (
      <div className="leave-page">
        <style>{leaveStyles}</style>
        <div className="state-box loading">Loading leave requests...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="leave-page">
        <style>{leaveStyles}</style>
        <div className="state-box error">Unable to load leave requests right now.</div>
      </div>
    );
  }

  return (
    <div className="leave-page">
      <style>{leaveStyles}</style>

      <header className="leave-header">
        <h1 className="leave-title">Leave Requests</h1>
        <p className="leave-subtitle">Review and manage employee leave requests.</p>
      </header>

      <section className="leave-toolbar" aria-label="Leave filters and search">
        <div className="filter-group">
          <input
            type="text"
            className="search-input"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search employee..."
            aria-label="Search leave requests by employee"
          />
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter leave requests by status"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <select
            className="filter-select"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label="Filter leave requests by type"
          >
            {typeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="table-panel" aria-labelledby="leave-requests-table-title">
        <h2 id="leave-requests-table-title" style={{ margin: "0 0 16px", fontSize: "1.2rem" }}>
          Leave Request List
        </h2>

        {filteredRequests.length === 0 ? (
          <div className="state-box empty">No leave requests match the current filters.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee name</th>
                  <th>Leave type</th>
                  <th>Start date</th>
                  <th>End date</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((request) => (
                  <tr key={request.id}>
                    <td className="employee-name">{request.employee}</td>
                    <td>{request.type}</td>
                    <td>{request.startDate}</td>
                    <td>{request.endDate}</td>
                    <td>{request.duration}</td>
                    <td>{request.reason}</td>
                    <td>
                      <span className={statusStyles[request.status] || "status-badge pending"}>
                        {request.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="action-button"
                        onClick={() => setSelectedLeaveId(request.id)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedRequest && (
        <section className="details-panel" aria-live="polite">
          <div className="details-header">
            <h2 className="details-title">Leave Request Details</h2>
            <span className={statusStyles[selectedRequest.status] || "status-badge pending"}>
              {selectedRequest.status}
            </span>
          </div>

          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Employee</span>
              <p className="detail-value">{selectedRequest.employee}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Leave type</span>
              <p className="detail-value">{selectedRequest.type}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Start date</span>
              <p className="detail-value">{selectedRequest.startDate}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">End date</span>
              <p className="detail-value">{selectedRequest.endDate}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Duration</span>
              <p className="detail-value">{selectedRequest.duration} day(s)</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Current status</span>
              <p className="detail-value">{selectedRequest.status}</p>
            </div>

            <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
              <span className="detail-label">Reason</span>
              <p className="detail-value">{selectedRequest.reason}</p>
            </div>

            <div className="detail-item" style={{ gridColumn: "1 / -1" }}>
              <span className="detail-label">Admin comment</span>
              <p className="detail-value">
                {selectedRequest.adminComment || "No admin comment provided."}
              </p>
            </div>
          </div>

          {selectedRequest.status === "Pending" && (
            <>
              <div className="comment-box">
                <label htmlFor="admin-comment" style={{ fontWeight: 700, color: "#374151" }}>
                  Admin comment (optional)
                </label>
                <textarea
                  id="admin-comment"
                  className="comment-input"
                  value={adminComment}
                  onChange={(event) => setAdminComment(event.target.value)}
                  placeholder="Add a comment if rejecting the leave request..."
                />
              </div>

              <div className="detail-action-group">
                <button
                  type="button"
                  className="approve-button"
                  disabled={actionLoadingId === selectedRequest.id}
                  onClick={() => handleApprove(selectedRequest.id)}
                >
                  {actionLoadingId === selectedRequest.id ? "Processing..." : "Approve"}
                </button>

                <button
                  type="button"
                  className="reject-button"
                  disabled={actionLoadingId === selectedRequest.id}
                  onClick={() => handleReject(selectedRequest.id)}
                >
                  {actionLoadingId === selectedRequest.id ? "Processing..." : "Reject"}
                </button>
              </div>
            </>
          )}

          {actionStatus && <div className="status-message">{actionStatus}</div>}
        </section>
      )}
    </div>
  );
}