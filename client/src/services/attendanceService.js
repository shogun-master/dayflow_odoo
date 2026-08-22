import api from "./api";

/**
 * Log check-in for today.
 * @returns {Promise<object>} Created attendance record.
 */
export const checkIn = async () => {
  const { data } = await api.post("/attendance/check-in");
  return data.attendance;
};

/**
 * Log check-out for today.
 * @returns {Promise<object>} Updated attendance record.
 */
export const checkOut = async () => {
  const { data } = await api.put("/attendance/check-out");
  return data.attendance;
};

/**
 * Fetch self-scoped attendance records for employee.
 * @param {{ view?: string, date?: string }} [params]
 * @returns {Promise<object[]>} List of attendance records.
 */
export const getAttendanceRecords = async (params = {}) => {
  const { data } = await api.get("/attendance/my", { params });
  return data.records;
};

/**
 * Fetch org-wide attendance records for Admin.
 * @param {{ userId?: string, date?: string, view?: string, page?: number, limit?: number }} [params]
 * @returns {Promise<{ records: object[], page: number, limit: number, total: number, totalPages: number }>}
 */
export const getAllAttendance = async (params = {}) => {
  const { data } = await api.get("/attendance/all", { params });
  return data;
};
