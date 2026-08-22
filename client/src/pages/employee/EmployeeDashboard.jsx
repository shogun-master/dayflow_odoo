import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getAttendanceRecords } from "../../services/attendanceService";
import { getLeaveRequests } from "../../services/leaveService";
import { DataState, PageHeader, Panel, StatGrid, StatusBadge, Table, formatDate, formatTime } from "../../components/Ui";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, attendanceError: "", leaveError: "", attendance: [], leaves: [] });
  const load = async () => {
    setState((current) => ({ ...current, loading: true, attendanceError: "", leaveError: "" }));
    const [attendanceResult, leaveResult] = await Promise.allSettled([getAttendanceRecords(), getLeaveRequests()]);
    setState({
      loading: false,
      attendance: attendanceResult.status === "fulfilled" ? attendanceResult.value : [],
      leaves: leaveResult.status === "fulfilled" ? leaveResult.value : [],
      attendanceError: attendanceResult.status === "rejected" ? attendanceResult.reason?.response?.data?.message || "Attendance could not be loaded." : "",
      leaveError: leaveResult.status === "rejected" ? leaveResult.reason?.response?.data?.message || "Leave activity could not be loaded." : "",
    });
  };
  useEffect(() => { load(); }, []);
  const today = new Date().toDateString();
  const todayRecord = state.attendance.find((record) => new Date(record.date).toDateString() === today);
  const pending = state.leaves.filter((leave) => leave.status === "pending").length;
  const present = state.attendance.filter((record) => record.status === "present").length;

  return <div className="page-stack"><PageHeader title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${user?.name?.split(" ")[0] || "there"}.`} description="Here is the pulse of your workday." />
    <DataState loading={state.loading}>
      <StatGrid stats={[{ label: "Attendance records", value: state.attendance.length }, { label: "Present days", value: present, tone: "blue" }, { label: "Leave balance", value: "—", tone: "gold" }, { label: "Pending leave", value: pending, tone: "rose" }]} />
      <div className="dashboard-columns"><Panel title="Today's attendance" action={<Link className="text-button" to="/employee/attendance">View all</Link>}><DataState error={state.attendanceError} onRetry={load}><div className="attendance-today"><div className="today-date">{formatDate(new Date())}<small>Current status</small><StatusBadge status={todayRecord?.status || "Not started"} /></div><div className="time-item"><span>Check in</span><strong>{formatTime(todayRecord?.checkIn)}</strong></div><div className="time-item"><span>Check out</span><strong>{formatTime(todayRecord?.checkOut)}</strong></div></div></DataState></Panel>
        <Panel title="Quick actions"><div className="quick-actions"><Link to="/employee/attendance">Track attendance <span>→</span></Link><Link to="/employee/leave">Apply for leave <span>→</span></Link><Link to="/employee/payroll">View payroll <span>→</span></Link><Link to="/employee/profile">Edit profile <span>→</span></Link></div></Panel></div>
      <Panel title="Recent leave activity"><DataState loading={false} error={state.leaveError} empty={!state.leaves.length ? "No leave requests yet." : ""} onRetry={load}><Table headers={["Type", "Dates", "Status"]}>{state.leaves.slice(0, 5).map((leave) => <tr key={leave.id}><td>{leave.type}</td><td>{formatDate(leave.startDate)} – {formatDate(leave.endDate)}</td><td><StatusBadge status={leave.status} /></td></tr>)}</Table></DataState></Panel>
    </DataState></div>;
}