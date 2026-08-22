import api from "./api";

/**
 * Fetch caller's self-scoped payroll records (read-only).
 * @returns {Promise<object[]>} Array of payroll objects.
 */
export const getMyPayroll = async () => {
  const { data } = await api.get("/payroll/my");
  return data.records;
};

/**
 * Fetch org-wide payroll records (Admin-only).
 * @param {{ month?: string, page?: number, limit?: number }} [params]
 * @returns {Promise<{ records: object[], page: number, limit: number, total: number, totalPages: number }>}
 */
export const getAllPayroll = async (params = {}) => {
  const { data } = await api.get("/payroll/all", { params });
  return data;
};

/**
 * Fetch single employee's payroll history (Admin-only).
 * @param {string} userId
 * @returns {Promise<object[]>} Array of payroll objects.
 */
export const getPayrollByUserId = async (userId) => {
  const { data } = await api.get(`/payroll/${userId}`);
  return data.records;
};

/**
 * Create or update employee payroll structure for a month (Admin-only).
 * @param {string} userId
 * @param {{ month: string, basicSalary: number, allowances?: number, deductions?: number }} payload
 * @returns {Promise<object>} Updated payroll object with server-calculated netPay.
 */
export const updatePayroll = async (userId, payload) => {
  const { data } = await api.put(`/payroll/${userId}`, payload);
  return data.payroll;
};
