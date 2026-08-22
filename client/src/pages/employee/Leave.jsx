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
    gap: 24px;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .leave-grid {
    display: grid;
    grid-template-columns: 360px 1fr;
    gap: 24px;
  }

  @media (max-width: 900px) {
    .leave-grid {
      grid-template-columns: 1fr;
    }
  }

  .card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 22px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .card-title {
    margin: 0 0 18px;
    font-size: 1.2rem;
    font-weight: 800;
    color: #0f172a;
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
    color: #334155;
  }

  .form-group input,
  .form-group select,
  .form-group textarea {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.95rem;
    color: #0f172a;
    background: #ffffff;
    outline: none;
  }

  .form-group input:focus,
  .form-group select:focus,
  .form-group textarea:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
  }

  .submit-btn {
    width: 100%;
    padding: 12px;
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 0.95rem;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .submit-btn:hover:not(:disabled) {
    background: #1d4ed8;
  }

  .submit-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .table-wrap {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    min-width: 600px;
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
  }

  .status-badge.approved {
    background: #e6f6ec;
    color: #1e9e5a;
  }

  .status-badge.rejected {
    background: #fbeAEA;
    color: #d64545;
  }

  .status-badge.pending {
    background: #fdf3dc;
    color: #b9790a;
  }

  .alert-error {
    padding: 12px 14px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 10px;
    color: #b91c1c;
    font-weight: 600;
    font-size: 0.9rem;
    margin-bottom: 14px;
  }

  .alert-success {
    padding: 12px 14px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 10px;
    color: #15803d;
    font-weight: 600;
    font-size: 0.9rem;
    margin-bottom: 14px;
  }

  .comment-text {
    font-size: 0.85rem;
    color: #64748b;
    font-style: italic;
    margin-top: 2px;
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

export default function Leave() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [form, setForm] = useState({
    type: "vacation",
    startDate: "",
    endDate: "",
    reason: "",
  });

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = {};
      if (statusFilter !== "all") params.status = statusFilter;
      const data = await leaveService.getLeaveRequests(params);
      setLeaves(data || []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to load leave history.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setErrorMsg("End date must be on or after start date");
      return;
    }

    setSubmitting(true);
    try {
      await leaveService.createLeaveRequest(form);
      setSuccessMsg("Leave application submitted successfully!");
      setForm({ type: "vacation", startDate: "", endDate: "", reason: "" });
      fetchLeaves();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to submit leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="leave-page">
      <style>{leaveStyles}</style>

      {successMsg && <div className="alert-success">{successMsg}</div>}
      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      <div className="leave-grid">
        {/* Application Form */}
        <div className="card">
          <h2 className="card-title">Apply for Time-Off</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="leave-type">Leave Type *</label>
              <select
                id="leave-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="vacation">Vacation</option>
                <option value="sick">Sick Leave</option>
                <option value="personal">Personal Leave</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="start-date">Start Date *</label>
              <input
                id="start-date"
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="end-date">End Date *</label>
              <input
                id="end-date"
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label htmlFor="reason">Reason *</label>
              <textarea
                id="reason"
                rows="3"
                required
                placeholder="State the reason for your time-off request..."
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
              />
            </div>

            <button type="submit" className="submit-btn" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
          </form>
        </div>

        {/* Leave Requests Table */}
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 className="card-title" style={{ margin: 0 }}>My Leave Requests</h2>
            <select
              style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: "0.88rem" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {loading ? (
            <p>Loading leave requests...</p>
          ) : leaves.length === 0 ? (
            <p>No leave requests found.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((item) => (
                    <tr key={item.id}>
                      <td style={{ fontWeight: 600 }}>{leaveTypeLabels[item.type] || item.type}</td>
                      <td>
                        {formatDate(item.startDate)} - {formatDate(item.endDate)}
                      </td>
                      <td>
                        <div>{item.reason}</div>
                        {item.adminComments && (
                          <div className="comment-text">Admin: {item.adminComments}</div>
                        )}
                      </td>
                      <td>
                        <span className={statusStyles[item.status] || "status-badge pending"}>
                          {statusLabels[item.status] || item.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}