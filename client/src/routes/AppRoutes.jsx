import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "../pages/Login";
import Register from "../pages/Register";
import EmployeeDashboard from "../pages/employee/EmployeeDashboard";
import Profile from "../pages/employee/Profile";
import Attendance from "../pages/employee/Attendance";
import Leave from "../pages/employee/Leave";
import Payroll from "../pages/employee/Payroll";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Employees from "../pages/admin/Employees";
import AdminAttendance from "../pages/admin/AdminAttendance";
import LeaveRequests from "../pages/admin/LeaveRequests";
import AdminPayroll from "../pages/admin/AdminPayroll";
import "../index.css";

const AppRoutes = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" exact element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
        <Route path="/employee/profile" element={<Profile />} />
        <Route path="/employee/attendance" element={<Attendance />} />
        <Route path="/employee/leave" element={<Leave />} />
        <Route path="/employee/payroll" element={<Payroll />} />

        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/employees" element={<Employees />} />
        <Route path="/admin/attendance" element={<AdminAttendance />} />
        <Route path="/admin/leaves" element={<LeaveRequests />} />
        <Route path="/admin/payroll" element={<AdminPayroll />} />
      </Routes>
    </Router>
  );
};

export default AppRoutes;