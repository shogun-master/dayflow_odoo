import api from "./api";

export const checkIn = async () => {
  const { data } = await api.post("/attendance/check-in");
  return data.attendance;
};

export const checkOut = async () => {
  const { data } = await api.put("/attendance/check-out");
  return data.attendance;
};

export const getAttendanceRecords = async (params = {}, all = false) => {
  const { data } = await api.get(all ? "/attendance/all" : "/attendance/my", { params });
  return data.attendance || [];
};

export const logAttendance = checkIn;