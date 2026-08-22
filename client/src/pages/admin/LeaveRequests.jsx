import { useState, useEffect, useCallback } from "react";
import * as leaveService from "../../services/leaveService";

const statusStyles = {
  approved: "status-badge approved",
  rejected: "status-badge rejected",
  pending: "status-badge pending",
};

const statusLabels = {
  approved: "Approved",
  rejected: "Rejected",
  pending: "Pending",
};

const leaveTypeLabels = {
  sick: "Sick Leave",
  vacation: "Vacation",
  personal: "Personal Leave",
  other: "Other",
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
    gap: 12px;
  }

  .filter-select {
    width: 100%;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    background: #ffffff;
    padding: 10px 12px;
    color: #111827;
    font-size: 0.95rem;
    outline: none;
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
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
  }

  .status-badge.pending {
    background: #fdf3dc;
    color: #b9790a;
  }

  .status-badge.approved {
    background: #e6f6ec;
    color: #1e9e5a;
  }

  .status-badge.rejected {
    background: #fbeaea;
    color: #d64545;
  }

  .btn-action {
    border: none;
    border-radius: 8px;
    padding: 6px 12px;
    font-weight: 700;
    cursor: pointer;
    font-size: 0.85rem;
    margin-right: 6px;
  }

  .btn-approve {
    background: #dcfce7;
    color: #166534;
  }

  .btn-reject {
    background: #fee2e2;
    color: #991b1b;
  }

  .btn-approve:hover, .btn-reject:hover {
    opacity: 0.9;
  }

  .btn-action:disabled {
    opacity: 0.5;
    cursor: not-allowed;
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

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(15, 23, 42, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 50;
    padding: 20px;
  }

  .modal-card {
    background: #ffffff;
    border-radius: 18px;
    padding: 24px;
    width: 100%;
    max-width: 500px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .modal-title {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 800;
  }

  .close-btn {
    background: transparent;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    color: #6b7280;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 16px;
  }

  .form-group label {
    font-size: 0.88rem;
    font-weight: 700;
    color: #374151;
  }

  .form-group textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 10px;
    font-size: 0.95rem;
    outline: none;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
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

  .pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid #e5e7eb;
  }
`;

const formatDate = (isoString) => {
  if (!isoString) return "-";
  return new Date(isoString).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function LeaveRequests() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Review Modal state
  const [reviewItem, setReviewItem] = useState(null);
  const [reviewMode, setReviewMode] = useState(""); // "approve" or "reject"
  const [adminComments, setAdminComments] = useState("");
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = { page, limit: 15 };
      if (statusFilter !== "all") params.status = statusFilter;

      const data = await leaveService.getAllLeaveRequests(params);
      setLeaves(data.leaves || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to load leave requests.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const openReviewModal = (item, mode) => {
    setReviewItem(item);
    setReviewMode(mode);
    setAdminComments("");
    setModalError("");
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setModalError("");

    if (reviewMode === "reject" && !adminComments.trim()) {
      setModalError("Rejection comment is required");
      return;
    }

    setModalSubmitting(true);
    try {
      if (reviewMode === "approve") {
        await leaveService.approveLeaveRequest(reviewItem.id, adminComments);
        setSuccessMsg(`Leave request for ${reviewItem.user?.name || "employee"} approved & attendance synced!`);
      } else {
        await leaveService.rejectLeaveRequest(reviewItem.id, adminComments);
        setSuccessMsg(`Leave request for ${reviewItem.user?.name || "employee"} rejected.`);
      }

      setReviewItem(null);
      fetchLeaves();
    } catch (err) {
      setModalError(err?.response?.data?.message || "Review submission failed.");
    } finally {
      setModalSubmitting(false);
    }
  };

  return (
    <div className="leave-page">
      <style>{leaveStyles}</style>

      <header className="leave-header">
        <h1 className="leave-title">Leave Approvals & Queue</h1>
        <p className="leave-subtitle">Review employee leave applications and manage approval workflows.</p>
      </header>

      <section className="leave-toolbar">
        <div className="filter-group">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          >
            <option value="pending">Pending Queue</option>
            <option value="approved">Approved Requests</option>
            <option value="rejected">Rejected Requests</option>
            <option value="all">All Requests</option>
          </select>
        </div>
      </section>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <section className="table-panel">
        {loading ? (
          <p>Loading leave queue...</p>
        ) : leaves.length === 0 ? (
          <p>No leave requests match the current filter.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID / Dept</th>
                  <th>Leave Type</th>
                  <th>Dates</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((item) => {
                  const empName = typeof item.user === "object" && item.user ? item.user.name : "Employee";
                  const empId = typeof item.user === "object" && item.user ? item.user.employeeId || "-" : "-";
                  const dept = typeof item.user === "object" && item.user ? item.user.department || "-" : "-";

                  return (
                    <tr key={item.id}>
                      <td className="employee-name">{empName}</td>
                      <td>{empId} / {dept}</td>
                      <td style={{ fontWeight: 600 }}>{leaveTypeLabels[item.type] || item.type}</td>
                      <td>{formatDate(item.startDate)} - {formatDate(item.endDate)}</td>
                      <td>
                        <div>{item.reason}</div>
                        {item.adminComments && (
                          <div style={{ fontSize: "0.82rem", color: "#64748b", fontStyle: "italic" }}>
                            Comment: {item.adminComments}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={statusStyles[item.status] || "status-badge pending"}>
                          {statusLabels[item.status] || item.status}
                        </span>
                      </td>
                      <td>
                        {item.status === "pending" ? (
                          <>
                            <button
                              type="button"
                              className="btn-action btn-approve"
                              onClick={() => openReviewModal(item, "approve")}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn-action btn-reject"
                              onClick={() => openReviewModal(item, "reject")}
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>Reviewed</span>
                        )}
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

      {/* Review Modal */}
      {reviewItem && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                {reviewMode === "approve" ? "Approve Leave Request" : "Reject Leave Request"}
              </h2>
              <button type="button" className="close-btn" onClick={() => setReviewItem(null)}>
                &times;
              </button>
            </div>

            <p style={{ margin: "0 0 16px", fontSize: "0.95rem", color: "#475569" }}>
              Applicant: <strong>{reviewItem.user?.name || "Employee"}</strong> ({formatDate(reviewItem.startDate)} to {formatDate(reviewItem.endDate)})
            </p>

            {modalError && <div className="alert-error" style={{ marginBottom: 16 }}>{modalError}</div>}

            <form onSubmit={handleReviewSubmit}>
              <div className="form-group">
                <label>
                  Admin Comment {reviewMode === "reject" ? "*" : "(Optional)"}
                </label>
                <textarea
                  rows="3"
                  required={reviewMode === "reject"}
                  placeholder={
                    reviewMode === "reject"
                      ? "Enter required rejection reason..."
                      : "Optional note for approval..."
                  }
                  value={adminComments}
                  onChange={(e) => setAdminComments(e.target.value)}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setReviewItem(null)}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn-action ${reviewMode === "approve" ? "btn-approve" : "btn-reject"}`}
                  disabled={modalSubmitting}
                  style={{ padding: "8px 20px" }}
                >
                  {modalSubmitting
                    ? "Submitting..."
                    : reviewMode === "approve"
                    ? "Confirm Approval"
                    : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}