import { useEffect, useMemo, useState } from "react";
import { getPayrollData } from "../../services/payrollService";

const MOCK_PAYROLL_DATA = [
  {
    id: 1,
    employeeId: "EMP-1001",
    name: "Alicia Brown",
    department: "Engineering",
    month: "2026-08",
    basicSalary: 6500,
    allowances: 1200,
    deductions: 750,
    netPay: 6950,
    status: "Paid",
  },
  {
    id: 2,
    employeeId: "EMP-1002",
    name: "Daniel Kim",
    department: "Finance",
    month: "2026-08",
    basicSalary: 5400,
    allowances: 900,
    deductions: 620,
    netPay: 5680,
    status: "Pending",
  },
  {
    id: 3,
    employeeId: "EMP-1003",
    name: "Priya Shah",
    department: "HR",
    month: "2026-08",
    basicSalary: 4700,
    allowances: 800,
    deductions: 450,
    netPay: 5050,
    status: "Paid",
  },
  {
    id: 4,
    employeeId: "EMP-1004",
    name: "Marcus Lee",
    department: "Operations",
    month: "2026-08",
    basicSalary: 6100,
    allowances: 1100,
    deductions: 800,
    netPay: 6400,
    status: "Review",
  },
  {
    id: 5,
    employeeId: "EMP-1005",
    name: "Sophia Martinez",
    department: "Engineering",
    month: "2026-07",
    basicSalary: 6600,
    allowances: 1250,
    deductions: 780,
    netPay: 7070,
    status: "Paid",
  },
  {
    id: 6,
    employeeId: "EMP-1006",
    name: "James Wilson",
    department: "Marketing",
    month: "2026-07",
    basicSalary: 4900,
    allowances: 850,
    deductions: 510,
    netPay: 5240,
    status: "Pending",
  },
  {
    id: 7,
    employeeId: "EMP-1007",
    name: "Nora Patel",
    department: "Sales",
    month: "2026-07",
    basicSalary: 5600,
    allowances: 1000,
    deductions: 700,
    netPay: 5900,
    status: "Paid",
  },
  {
    id: 8,
    employeeId: "EMP-1008",
    name: "Ethan Davis",
    department: "Customer Success",
    month: "2026-08",
    basicSalary: 5100,
    allowances: 950,
    deductions: 670,
    netPay: 5380,
    status: "Draft",
  },
];

const STATUS_CLASSES = {
  Paid: "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200",
  Pending: "bg-amber-100 text-amber-700 ring-1 ring-amber-200",
  Review: "bg-sky-100 text-sky-700 ring-1 ring-sky-200",
  Draft: "bg-slate-200 text-slate-700 ring-1 ring-slate-300",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));

const monthLabel = (monthValue) => {
  if (!monthValue) return "—";
  const date = new Date(`${monthValue}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) return monthValue;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
};

const computeNetPay = (basicSalary, allowances, deductions) => {
  return Number(basicSalary || 0) + Number(allowances || 0) - Number(deductions || 0);
};

export default function AdminPayroll() {
  const [payrollData, setPayrollData] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [draftRecord, setDraftRecord] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadPayroll = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await getPayrollData();

        const payload =
          Array.isArray(response) ? response :
          Array.isArray(response?.payroll) ? response.payroll :
          Array.isArray(response?.data?.payroll) ? response.data.payroll :
          MOCK_PAYROLL_DATA;

        if (active) {
          setPayrollData(payload.length ? payload : MOCK_PAYROLL_DATA);
        }
      } catch (err) {
        if (active) {
          setError("Unable to load payroll data. Showing local mock data for preview.");
          setPayrollData(MOCK_PAYROLL_DATA);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(loadPayroll, 500);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  const months = useMemo(
    () => ["all", ...new Set(payrollData.map((item) => item.month))],
    [payrollData]
  );

  const departments = useMemo(
    () => ["all", ...new Set(payrollData.map((item) => item.department))],
    [payrollData]
  );

  const statuses = useMemo(
    () => ["all", ...new Set(payrollData.map((item) => item.status))],
    [payrollData]
  );

  const filteredPayroll = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return payrollData.filter((item) => {
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.employeeId.toLowerCase().includes(query);

      const matchesMonth = selectedMonth === "all" || item.month === selectedMonth;
      const matchesDepartment =
        selectedDepartment === "all" || item.department === selectedDepartment;
      const matchesStatus = selectedStatus === "all" || item.status === selectedStatus;

      return matchesSearch && matchesMonth && matchesDepartment && matchesStatus;
    });
  }, [payrollData, searchTerm, selectedDepartment, selectedMonth, selectedStatus]);

  const summary = useMemo(() => {
    const totalEmployees = payrollData.length;
    const totalPayroll = payrollData.reduce((sum, item) => sum + Number(item.netPay || 0), 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const thisMonthPayroll = payrollData
      .filter((item) => item.month === currentMonth)
      .reduce((sum, item) => sum + Number(item.netPay || 0), 0);
    const averageSalary = totalEmployees ? totalPayroll / totalEmployees : 0;

    return {
      totalEmployees,
      totalPayroll,
      thisMonthPayroll,
      averageSalary,
    };
  }, [payrollData]);

  const handleViewDetails = (record) => {
    setSelectedRecord(record);
    setDraftRecord(null);
  };

  const handleEdit = (record) => {
    setSelectedRecord(record);
    setDraftRecord({
      ...record,
      basicSalary: Number(record.basicSalary),
      allowances: Number(record.allowances),
      deductions: Number(record.deductions),
    });
  };

  const handleDraftChange = (field, value) => {
    setDraftRecord((current) => {
      if (!current) return current;

      const nextValue = field === "status" ? value : Number(value || 0);
      const updated = { ...current, [field]: nextValue };

      if (field !== "status") {
        updated.netPay = computeNetPay(updated.basicSalary, updated.allowances, updated.deductions);
      }

      return updated;
    });
  };

  const handleSave = () => {
    if (!draftRecord) return;

    const updatedPayroll = payrollData.map((entry) =>
      entry.id === draftRecord.id
        ? {
            ...entry,
            basicSalary: Number(draftRecord.basicSalary || 0),
            allowances: Number(draftRecord.allowances || 0),
            deductions: Number(draftRecord.deductions || 0),
            netPay: computeNetPay(
              draftRecord.basicSalary,
              draftRecord.allowances,
              draftRecord.deductions
            ),
            status: draftRecord.status,
          }
        : entry
    );

    setPayrollData(updatedPayroll);
    const updatedSelected = updatedPayroll.find((entry) => entry.id === draftRecord.id) || null;
    setSelectedRecord(updatedSelected);
    setDraftRecord(null);
  };

  const summaryCards = [
    {
      label: "Total Employees",
      value: summary.totalEmployees,
      accent: "from-blue-500 to-indigo-600",
    },
    {
      label: "Total Payroll",
      value: formatCurrency(summary.totalPayroll),
      accent: "from-emerald-500 to-teal-600",
    },
    {
      label: "This Month",
      value: formatCurrency(summary.thisMonthPayroll),
      accent: "from-violet-500 to-purple-600",
    },
    {
      label: "Average Salary",
      value: formatCurrency(summary.averageSalary),
      accent: "from-amber-400 to-orange-500",
    },
  ];

  const detailRecord = draftRecord || selectedRecord;

  return (
    <div className="space-y-6 text-slate-800">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Payroll Management
          </p>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Payroll</h1>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
        >
          Generate Payroll
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className={`h-1.5 w-full bg-gradient-to-r ${card.accent}`} />
            <div className="p-5">
              <p className="text-sm font-semibold text-slate-500">{card.label}</p>
              <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">
                {card.value}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.9fr_0.95fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Payroll Ledger</h2>
              <p className="text-sm text-slate-500">Track monthly payroll status across departments.</p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search employee"
                className="min-w-[180px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white"
              />

              <select
                value={selectedMonth}
                onChange={(event) => setSelectedMonth(event.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white"
              >
                {months.map((month) => (
                  <option key={month} value={month}>
                    {month === "all" ? "All Months" : monthLabel(month)}
                  </option>
                ))}
              </select>

              <select
                value={selectedDepartment}
                onChange={(event) => setSelectedDepartment(event.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white"
              >
                {departments.map((department) => (
                  <option key={department} value={department}>
                    {department === "all" ? "All Departments" : department}
                  </option>
                ))}
              </select>

              <select
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status === "all" ? "All Status" : status}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : filteredPayroll.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
              <p className="text-lg font-semibold text-slate-700">No payroll records found</p>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or changing the filter criteria.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-600">
                    <th className="px-3 py-3 font-semibold">Employee ID</th>
                    <th className="px-3 py-3 font-semibold">Name</th>
                    <th className="px-3 py-3 font-semibold">Department</th>
                    <th className="px-3 py-3 font-semibold">Month</th>
                    <th className="px-3 py-3 font-semibold">Basic Salary</th>
                    <th className="px-3 py-3 font-semibold">Allowances</th>
                    <th className="px-3 py-3 font-semibold">Deductions</th>
                    <th className="px-3 py-3 font-semibold">Net Pay</th>
                    <th className="px-3 py-3 font-semibold">Status</th>
                    <th className="px-3 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayroll.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 align-middle hover:bg-slate-50">
                      <td className="px-3 py-3 font-medium text-slate-700">{item.employeeId}</td>
                      <td className="px-3 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-3 py-3 text-slate-600">{item.department}</td>
                      <td className="px-3 py-3 text-slate-600">{monthLabel(item.month)}</td>
                      <td className="px-3 py-3 text-slate-600">{formatCurrency(item.basicSalary)}</td>
                      <td className="px-3 py-3 text-slate-600">{formatCurrency(item.allowances)}</td>
                      <td className="px-3 py-3 text-slate-600">{formatCurrency(item.deductions)}</td>
                      <td className="px-3 py-3 font-semibold text-slate-900">{formatCurrency(item.netPay)}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CLASSES[item.status] || "bg-slate-100 text-slate-700"}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(item)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500"
                          >
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                Details
              </p>
              <h2 className="text-xl font-bold text-slate-900">Payroll Record</h2>
            </div>
            {detailRecord && !draftRecord && (
              <button
                type="button"
                onClick={() => handleEdit(detailRecord)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Edit
              </button>
            )}
          </div>

          {!detailRecord ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
              Select an employee to review their payroll details.
            </div>
          ) : draftRecord ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {draftRecord.employeeId}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{draftRecord.name}</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <span>Basic Salary</span>
                  <input
                    type="number"
                    value={draftRecord.basicSalary}
                    onChange={(event) => handleDraftChange("basicSalary", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <span>Allowances</span>
                  <input
                    type="number"
                    value={draftRecord.allowances}
                    onChange={(event) => handleDraftChange("allowances", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <span>Deductions</span>
                  <input
                    type="number"
                    value={draftRecord.deductions}
                    onChange={(event) => handleDraftChange("deductions", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <span>Status</span>
                  <select
                    value={draftRecord.status}
                    onChange={(event) => handleDraftChange("status", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
                  >
                    {Object.keys(STATUS_CLASSES).map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">Updated Net Pay</span>
                  <span className="text-lg font-black text-slate-900">
                    {formatCurrency(draftRecord.netPay)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setDraftRecord(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                  {selectedRecord.employeeId}
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{selectedRecord.name}</h3>
                <p className="text-sm text-slate-600">{selectedRecord.department}</p>
              </div>

              <dl className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-500">Month</dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {monthLabel(selectedRecord.month)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-500">Basic Salary</dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {formatCurrency(selectedRecord.basicSalary)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-500">Allowances</dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {formatCurrency(selectedRecord.allowances)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-500">Deductions</dt>
                  <dd className="text-sm font-semibold text-slate-900">
                    {formatCurrency(selectedRecord.deductions)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <dt className="text-sm text-slate-500">Net Pay</dt>
                  <dd className="text-sm font-black text-slate-900">
                    {formatCurrency(selectedRecord.netPay)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-slate-500">Status</dt>
                  <dd>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CLASSES[selectedRecord.status] || "bg-slate-100 text-slate-700"}`}
                    >
                      {selectedRecord.status}
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}