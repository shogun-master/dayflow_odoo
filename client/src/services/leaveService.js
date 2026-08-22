import api from "./api";

/**
 * Submit a new leave request.
 * @param {{ type: string, startDate: string, endDate: string, reason: string }} payload
 * @returns {Promise<object>} Created leave object.
 */
export const createLeaveRequest = async (payload) => {
  const { data } = await api.post("/leave", payload);
  return data.leave;
};

/**
 * Fetch self-scoped leave requests for current employee.
 * @param {{ status?: string }} [params]
 * @returns {Promise<object[]>} Array of leave objects.
 */
export const getLeaveRequests = async (params = {}) => {
  const { data } = await api.get("/leave/my", { params });
  return data.leaves;
};

/**
 * Fetch org-wide leave requests for Admin.
 * @param {{ status?: string, userId?: string, page?: number, limit?: number }} [params]
 * @returns {Promise<{ leaves: object[], page: number, limit: number, total: number, totalPages: number }>}
 */
export const getAllLeaveRequests = async (params = {}) => {
  const { data } = await api.get("/leave/all", { params });
  return data;
};

/**
 * Approve a pending leave request (Admin-only).
 * @param {string} id
 * @param {string} [adminComments]
 * @returns {Promise<object>} Updated leave object.
 */
export const approveLeaveRequest = async (id, adminComments = "") => {
  const { data } = await api.put(`/leave/${id}/approve`, { adminComments });
  return data.leave;
};

/**
 * Reject a pending leave request (Admin-only). Requires non-empty adminComments.
 * @param {string} id
 * @param {string} adminComments
 * @returns {Promise<object>} Updated leave object.
 */
export const rejectLeaveRequest = async (id, adminComments) => {
  const { data } = await api.put(`/leave/${id}/reject`, { adminComments });
  return data.leave;
};
