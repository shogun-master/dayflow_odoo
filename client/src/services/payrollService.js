import api from "./api";

export const getPayrollData = async () => {
  const { data } = await api.get("/payroll/data");
  return Array.isArray(data) ? data : data.payroll || [];
};