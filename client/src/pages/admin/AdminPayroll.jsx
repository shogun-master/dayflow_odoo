import { useState, useEffect, useCallback } from "react";
import * as payrollService from "../../services/payrollService";

const payrollStyles = `
  .payroll-page {
    display: flex;
    flex-direction: column;
    gap: 22px;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .payroll-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .payroll-title {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .payroll-subtitle {
    margin: 0;
    color: #6b7280;
    font-size: 1rem;
  }

  .payroll-toolbar {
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

  .filter-input {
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
    min-width: 760px;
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

  .action-button {
    border: none;
    border-radius: 8px;
    background: #eff6ff;
    color: #1d4ed8;
    font-weight: 700;
    padding: 6px 12px;
    cursor: pointer;
    font-size: 0.85rem;
  }

  .action-button:hover {
    background: #dbeafe;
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
    margin-bottom: 14px;
  }

  .form-group label {
    font-size: 0.85rem;
    font-weight: 700;
    color: #374151;
  }

  .form-group input {
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    font-size: 0.95rem;
  }

  .preview-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 12px;
    padding: 14px;
    margin: 16px 0;
  }

  .preview-row {
    display: flex;
    justify-content: space-between;
    font-size: 0.95rem;
    font-weight: 700;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }

  .btn-primary {
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 8px;
    padding: 8px 18px;
    font-weight: 700;
    cursor: pointer;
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

  .pagination {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid #e5e7eb;
  }
`;

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount || 0);
};

export default function AdminPayroll() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Edit Modal State
  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({
    month: "2026-08",
    basicSalary: 0,
    allowances: 0,
    deductions: 0,
  });
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState("");

  const fetchPayroll = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = { page, limit: 15 };
      if (selectedMonth) params.month = selectedMonth;

      const data = await payrollService.getAllPayroll(params);
      setRecords(data.records || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to load payroll list.");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, page]);

  useEffect(() => {
    fetchPayroll();
  }, [fetchPayroll]);

  const openEditModal = (item) => {
    const userId = typeof item.user === "object" && item.user ? item.user.id || item.user._id : item.user;
    setEditItem({ ...item, userId });
    setEditForm({
      month: item.month || new Date().toISOString().slice(0, 7),
      basicSalary: item.basicSalary || 0,
      allowances: item.allowances || 0,
      deductions: item.deductions || 0,
    });
    setModalError("");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setModalError("");
    setModalSubmitting(true);
    try {
      await payrollService.updatePayroll(editItem.userId, {
        month: editForm.month,
        basicSalary: Number(editForm.basicSalary),
        allowances: Number(editForm.allowances),
        deductions: Number(editForm.deductions),
      });

      setSuccessMsg("Payroll record updated successfully! Net pay recalculated server-side.");
      setEditItem(null);
      fetchPayroll();
    } catch (err) {
      setModalError(err?.response?.data?.message || "Failed to update payroll.");
    } finally {
      setModalSubmitting(false);
    }
  };

  const computedPreviewNetPay =
    Number(editForm.basicSalary || 0) +
    Number(editForm.allowances || 0) -
    Number(editForm.deductions || 0);

  return (
    <div className="payroll-page">
      <style>{payrollStyles}</style>

      <header className="payroll-header">
        <h1 className="payroll-title">Organization Payroll Control</h1>
        <p className="payroll-subtitle">Manage employee salary structures, allowances, and deductions.</p>
      </header>

      <section className="payroll-toolbar">
        <div className="filter-group">
          <input
            type="month"
            className="filter-input"
            value={selectedMonth}
            onChange={(e) => { setSelectedMonth(e.target.value); setPage(1); }}
            placeholder="Select Pay Period"
          />
        </div>
        {selectedMonth && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => { setSelectedMonth(""); setPage(1); }}
          >
            Clear Month Filter
          </button>
        )}
      </section>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {successMsg && <div className="alert-success">{successMsg}</div>}

      <section className="table-panel">
        {loading ? (
          <p>Loading payroll records...</p>
        ) : records.length === 0 ? (
          <p>No payroll records match current filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>ID / Dept</th>
                  <th>Pay Period</th>
                  <th>Basic Salary</th>
                  <th>Allowances</th>
                  <th>Deductions</th>
                  <th>Net Take-Home Pay</th>
                  <th>Action</th>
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
                      <td>{empId} / {dept}</td>
                      <td style={{ fontWeight: 600 }}>{rec.month}</td>
                      <td>{formatCurrency(rec.basicSalary)}</td>
                      <td style={{ color: "#16a34a" }}>+{formatCurrency(rec.allowances)}</td>
                      <td style={{ color: "#dc2626" }}>-{formatCurrency(rec.deductions)}</td>
                      <td style={{ fontWeight: 800, color: "#2563eb" }}>{formatCurrency(rec.netPay)}</td>
                      <td>
                        <button
                          type="button"
                          className="action-button"
                          onClick={() => openEditModal(rec)}
                        >
                          Edit Structure
                        </button>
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

      {/* Edit Payroll Modal */}
      {editItem && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 className="modal-title">
                Edit Payroll: {typeof editItem.user === "object" ? editItem.user.name : "Employee"}
              </h2>
              <button type="button" className="close-btn" onClick={() => setEditItem(null)}>
                &times;
              </button>
            </div>

            {modalError && <div className="alert-error" style={{ marginBottom: 14 }}>{modalError}</div>}

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Pay Period (YYYY-MM) *</label>
                <input
                  type="month"
                  required
                  value={editForm.month}
                  onChange={(e) => setEditForm({ ...editForm, month: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Basic Salary ($) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={editForm.basicSalary}
                  onChange={(e) => setEditForm({ ...editForm, basicSalary: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Allowances ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.allowances}
                  onChange={(e) => setEditForm({ ...editForm, allowances: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Deductions ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editForm.deductions}
                  onChange={(e) => setEditForm({ ...editForm, deductions: e.target.value })}
                />
              </div>

              <div className="preview-box">
                <div className="preview-row">
                  <span>Computed Net Take-Home:</span>
                  <span style={{ color: "#2563eb" }}>{formatCurrency(computedPreviewNetPay)}</span>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setEditItem(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={modalSubmitting}>
                  {modalSubmitting ? "Saving..." : "Save Payroll Structure"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}