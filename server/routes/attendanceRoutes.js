const express = require("express");
const router = express.Router();
const attendanceController = require("../Controllers/attendanceController");

// Attendance routes following the project's router mounting convention
// The server.js mounts these as: app.use('/api/attendance', attendanceRoutes)

// Therefore route definitions use paths relative to /api/attendance

// POST /api/attendance/check-in
// Authenticated employee only
router.post("/check-in", attendanceController.checkIn);

// PUT /api/attendance/check-out
// Authenticated employee only
router.put("/check-out", attendanceController.checkOut);

// GET /api/attendance/my
// Authenticated employee only - return only the employee's own attendance
router.get("/my", attendanceController.myAttendance);

// GET /api/attendance/all
// Admin/HR only - return all attendance records
router.get("/all", attendanceController.allAttendance);

module.exports = router;