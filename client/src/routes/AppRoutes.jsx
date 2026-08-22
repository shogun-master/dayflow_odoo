import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../constants/roles";

import Login from "../pages/Login";
import Register from "../pages/Register";

import EmployeeLayout from "../layouts/EmployeeLayout";
import EmployeeDashboard from "../pages/employee/EmployeeDashboard";
import Profile from "../pages/employee/Profile";
import Attendance from "../pages/employee/Attendance";
import Leave from "../pages/employee/Leave";
import Payroll from "../pages/employee/Payroll";

import AdminLayout from "../layouts/AdminLayout";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Employees from "../pages/admin/Employees";
import AdminAttendance from "../pages/admin/AdminAttendance";
import LeaveRequests from "../pages/admin/LeaveRequests";
import AdminPayroll from "../pages/admin/AdminPayroll";

const AppRoutes = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Employee-facing routes: any authenticated user */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/employee/dashboard"
            element={
              <EmployeeLayout>
                <EmployeeDashboard />
              </EmployeeLayout>
            }
          />
          <Route
            path="/employee/profile"
            element={
              <EmployeeLayout>
                <Profile />
              </EmployeeLayout>
            }
          />
          <Route
            path="/employee/attendance"
            element={
              <EmployeeLayout>
                <Attendance />
              </EmployeeLayout>
            }
          />
          <Route
            path="/employee/leave"
            element={
              <EmployeeLayout>
                <Leave />
              </EmployeeLayout>
            }
          />
          <Route
            path="/employee/payroll"
            element={
              <EmployeeLayout>
                <Payroll />
              </EmployeeLayout>
            }
          />
        </Route>

        {/* Admin-only routes */}
        <Route element={<AdminRoute />}>
          <Route
            path="/admin/dashboard"
            element={
              <AdminLayout>
                <AdminDashboard />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/employees"
            element={
              <AdminLayout>
                <Employees />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <AdminLayout>
                <AdminAttendance />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/leaves"
            element={
              <AdminLayout>
                <LeaveRequests />
              </AdminLayout>
            }
          />
          <Route
            path="/admin/payroll"
            element={
              <AdminLayout>
                <AdminPayroll />
              </AdminLayout>
            }
          />
        </Route>

        {/* Unknown routes fall back to the landing redirect logic above */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
};

export default AppRoutes;
