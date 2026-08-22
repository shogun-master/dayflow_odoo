import api from "./api";

export const createLeaveRequest = async (leaveData) => {
  const { data } = await api.post("/leave", leaveData);
  return data.leave;
};

export const getLeaveRequests = async (params = {}, all = false) => {
  const { data } = await api.get(all ? "/leave/all" : "/leave/my", { params });
  return data.leaves || [];
};

export const reviewLeaveRequest = async (id, decision, comment = "") => {
  const { data } = await api.put(`/leave/${id}/${decision}`, { comment });
  return data.leave;
};