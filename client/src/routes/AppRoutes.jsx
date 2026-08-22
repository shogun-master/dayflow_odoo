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
import "../index.css";

/**
 * Shown while AuthContext is verifying a stored session on first load, so
 * guards below don't flash a redirect before we actually know whether the
 * user is authenticated.
 */
const AuthCheckingScreen = () => <div className="app-loading">Loading…</div>;

/**
 * Gate for any route that requires a logged-in user, regardless of role.
 * Wrap a group of <Route> children in this via a parent
 * <Route element={<ProtectedRoute />}>. Unauthenticated visitors are sent
 * to /login. Client-side only — the real enforcement is always the
 * `protect` middleware on the API (Rules.md §3.2).
 */
export const ProtectedRoute = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <AuthCheckingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

/**
 * Gate for Admin-only routes. Implies ProtectedRoute's behavior (redirects
 * unauthenticated visitors to /login) and additionally redirects any
 * authenticated non-Admin to "/". Client-side only — the API's
 * `authorizeRoles("Admin")` middleware is the real security boundary.
 */
export const AdminRoute = () => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <AuthCheckingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== ROLES.ADMIN) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

/**
 * Landing route ("/"). Rather than duplicating <Login /> here (the
 * original placeholder did), send the visitor somewhere useful: an
 * unauthenticated visitor goes to /login; an authenticated one goes to
 * their role's dashboard. This also gives AdminRoute's "redirect to /"
 * behavior a sensible destination instead of a dead end.
 */
const RootRedirect = () => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <AuthCheckingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={user.role === ROLES.ADMIN ? "/admin/dashboard" : "/employee/dashboard"}
      replace
    />
  );
};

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
