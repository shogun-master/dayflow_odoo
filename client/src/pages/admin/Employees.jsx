import { useMemo, useState } from "react";

const mockEmployees = [
  {
    id: "EMP001",
    name: "Aisha Patel",
    email: "aisha.patel@dayflow.com",
    phone: "+1 (415) 555-0142",
    department: "Engineering",
    designation: "Frontend Developer",
    status: "Active",
    joiningDate: "2024-01-18",
  },
  {
    id: "EMP002",
    name: "Daniel Kim",
    email: "daniel.kim@dayflow.com",
    phone: "+1 (415) 555-0187",
    department: "Human Resources",
    designation: "HR Manager",
    status: "Active",
    joiningDate: "2023-06-12",
  },
  {
    id: "EMP003",
    name: "Priya Shah",
    email: "priya.shah@dayflow.com",
    phone: "+1 (415) 555-0135",
    department: "Finance",
    designation: "Payroll Analyst",
    status: "On Leave",
    joiningDate: "2022-09-05",
  },
  {
    id: "EMP004",
    name: "Marcus Lewis",
    email: "marcus.lewis@dayflow.com",
    phone: "+1 (415) 555-0103",
    department: "Operations",
    designation: "Operations Lead",
    status: "Inactive",
    joiningDate: "2021-10-20",
  },
  {
    id: "EMP005",
    name: "Sophia Nguyen",
    email: "sophia.nguyen@dayflow.com",
    phone: "+1 (415) 555-0178",
    department: "Marketing",
    designation: "Marketing Specialist",
    status: "Active",
    joiningDate: "2024-03-09",
  },
];

const statusOptions = ["All", "Active", "Inactive", "On Leave"];

const statusStyles = {
  Active: "status-badge active",
  Inactive: "status-badge inactive",
  "On Leave": "status-badge on-leave",
};

const employeeStyles = `
  .employees-page {
    display: flex;
    flex-direction: column;
    gap: 22px;
    color: #111827;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .employees-header {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .employees-title {
    margin: 0;
    font-size: clamp(1.7rem, 2vw, 2.4rem);
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
  }

  .employees-subtitle {
    margin: 0;
    color: #6b7280;
    font-size: 1rem;
  }

  .employees-toolbar {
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

  .search-field {
    flex: 1 1 240px;
    min-width: 180px;
  }

  .search-input,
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

  .search-input:focus,
  .filter-select:focus {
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

  .status-badge.active {
    background: #ecfdf5;
    color: #047857;
    border-color: #6ee7b7;
  }

  .status-badge.inactive {
    background: #fef2f2;
    color: #b91c1c;
    border-color: #fca5a5;
  }

  .status-badge.on-leave {
    background: #fff7ed;
    color: #c2410c;
    border-color: #fdba74;
  }

  .action-button {
    border: none;
    border-radius: 10px;
    background: #eff6ff;
    color: #1d4ed8;
    font-weight: 700;
    padding: 8px 12px;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .action-button:hover {
    background: #dbeafe;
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
    align-items: center;
    justify-content: space-between;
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
    text-transform: uppercase;
    letter-spacing: 0.04em;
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
    .employees-toolbar {
      flex-direction: column;
      align-items: stretch;
    }

    .details-grid {
      grid-template-columns: 1fr;
    }
  }
`;

export default function Employees() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedEmployee, setSelectedEmployee] = useState(mockEmployees[0]);
  const [isLoading] = useState(false);
  const [isError] = useState(false);

  const filteredEmployees = useMemo(() => {
    return mockEmployees.filter((employee) => {
      const matchesSearch =
        employee.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        employee.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "All" || employee.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, statusFilter]);

  const selectedEmployeeData = selectedEmployee && filteredEmployees.some((emp) => emp.id === selectedEmployee.id)
    ? selectedEmployee
    : filteredEmployees[0] || null;

  if (isLoading) {
    return (
      <div className="employees-page">
        <style>{employeeStyles}</style>
        <div className="state-box loading">Loading employees...</div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="employees-page">
        <style>{employeeStyles}</style>
        <div className="state-box error">Unable to load employee data right now.</div>
      </div>
    );
  }

  return (
    <div className="employees-page">
      <style>{employeeStyles}</style>

      <header className="employees-header">
        <h1 className="employees-title">Employees</h1>
        <p className="employees-subtitle">Manage and view employee information.</p>
      </header>

      <section className="employees-toolbar" aria-label="Employee filters and search">
        <div className="search-field">
          <input
            type="text"
            className="search-input"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search employees..."
            aria-label="Search employees"
          />
        </div>

        <div className="search-field" style={{ maxWidth: 220 }}>
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter employees by status"
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="table-panel" aria-labelledby="employees-table-heading">
        <h2 id="employees-table-heading" style={{ margin: "0 0 16px", fontSize: "1.2rem" }}>
          Employee Directory
        </h2>

        {filteredEmployees.length === 0 ? (
          <div className="state-box empty">No employees match your current search or filter.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Employee Name</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Employment Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td>{employee.id}</td>
                    <td className="employee-name">{employee.name}</td>
                    <td>{employee.email}</td>
                    <td>{employee.department}</td>
                    <td>{employee.designation}</td>
                    <td>
                      <span className={statusStyles[employee.status] || "status-badge active"}>
                        {employee.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="action-button"
                        onClick={() => setSelectedEmployee(employee)}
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

      {selectedEmployeeData && (
        <section className="details-panel" aria-live="polite">
          <div className="details-header">
            <h2 className="details-title">Employee Details</h2>
            <span className={statusStyles[selectedEmployeeData.status] || "status-badge active"}>
              {selectedEmployeeData.status}
            </span>
          </div>

          <div className="details-grid">
            <div className="detail-item">
              <span className="detail-label">Employee ID</span>
              <p className="detail-value">{selectedEmployeeData.id}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Full name</span>
              <p className="detail-value">{selectedEmployeeData.name}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Email</span>
              <p className="detail-value">{selectedEmployeeData.email}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Phone</span>
              <p className="detail-value">{selectedEmployeeData.phone}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Department</span>
              <p className="detail-value">{selectedEmployeeData.department}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Designation</span>
              <p className="detail-value">{selectedEmployeeData.designation}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Employment status</span>
              <p className="detail-value">{selectedEmployeeData.status}</p>
            </div>

            <div className="detail-item">
              <span className="detail-label">Joining date</span>
              <p className="detail-value">{selectedEmployeeData.joiningDate}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}