import { useState, useEffect } from "react";
import * as payrollService from "../../services/payrollService";

const payrollStyles = `
  .payroll-page {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 900px;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .summary-card {
    background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
    color: #ffffff;
    border-radius: 20px;
    padding: 28px;
    box-shadow: 0 14px 30px rgba(15, 23, 42, 0.15);
  }

  .summary-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    padding-bottom: 14px;
  }

  .summary-title {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 700;
    color: #94a3b8;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .summary-month {
    font-size: 1.1rem;
    font-weight: 700;
    color: #38bdf8;
  }

  .net-pay-amount {
    font-size: 2.8rem;
    font-weight: 800;
    margin: 4px 0 24px;
    letter-spacing: -0.04em;
    color: #ffffff;
  }

  .breakdown-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }

  @media (max-width: 640px) {
    .breakdown-grid {
      grid-template-columns: 1fr;
    }
  }

  .breakdown-item {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 14px;
    padding: 14px 16px;
  }

  .breakdown-label {
    display: block;
    font-size: 0.78rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #94a3b8;
    margin-bottom: 4px;
  }

  .breakdown-value {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
  }

  .breakdown-value.allowance {
    color: #4ade80;
  }

  .breakdown-value.deduction {
    color: #f87171;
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

  .alert-error {
    padding: 12px 16px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 10px;
    color: #b91c1c;
    font-weight: 600;
  }
`;

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount || 0);
};

export default function Payroll() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await payrollService.getMyPayroll();
        if (isMounted) setRecords(data || []);
      } catch (err) {
        if (isMounted) setErrorMsg(err?.response?.data?.message || "Failed to load payroll details.");
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const latestRecord = records[0];

  return (
    <div className="payroll-page">
      <style>{payrollStyles}</style>

      {errorMsg && <div className="alert-error">{errorMsg}</div>}

      {loading ? (
        <p>Loading payroll breakdown...</p>
      ) : latestRecord ? (
        <>
          {/* Current Pay Period Summary */}
          <section className="summary-card">
            <div className="summary-header">
              <span className="summary-title">Current Net Take-Home Pay</span>
              <span className="summary-month">Pay Period: {latestRecord.month}</span>
            </div>

            <div className="net-pay-amount">{formatCurrency(latestRecord.netPay)}</div>

            <div className="breakdown-grid">
              <div className="breakdown-item">
                <span className="breakdown-label">Basic Salary</span>
                <p className="breakdown-value">{formatCurrency(latestRecord.basicSalary)}</p>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Allowances</span>
                <p className="breakdown-value allowance">+{formatCurrency(latestRecord.allowances)}</p>
              </div>
              <div className="breakdown-item">
                <span className="breakdown-label">Deductions</span>
                <p className="breakdown-value deduction">-{formatCurrency(latestRecord.deductions)}</p>
              </div>
            </div>
          </section>

          {/* Historical Payslips */}
          <section className="card">
            <h2 className="card-title">Payroll History</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Pay Period</th>
                    <th>Basic Salary</th>
                    <th>Allowances</th>
                    <th>Deductions</th>
                    <th>Net Take-Home Pay</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec.id}>
                      <td style={{ fontWeight: 700 }}>{rec.month}</td>
                      <td>{formatCurrency(rec.basicSalary)}</td>
                      <td style={{ color: "#16a34a" }}>+{formatCurrency(rec.allowances)}</td>
                      <td style={{ color: "#dc2626" }}>-{formatCurrency(rec.deductions)}</td>
                      <td style={{ fontWeight: 700, color: "#2563eb" }}>{formatCurrency(rec.netPay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="card">
          <p>No payroll breakdown issued for your account yet.</p>
        </div>
      )}
    </div>
  );
}