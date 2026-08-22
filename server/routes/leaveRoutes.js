const express = require("express");
const router = express.Router();
const leaveController = require("../Controllers/leaveController");

// Leave routes following the project's router mounting convention
// The server.js mounts these as: app.use('/api/leave', leaveRoutes)

// Therefore route definitions use paths relative to /api/leave

// POST /api/leaves
// Authenticated employee only
router.post("/", leaveController.createLeave);

// GET /api/leaves/my
// Authenticated employee only - return only the employee's own leave requests
router.get("/my", leaveController.myLeave);

// GET /api/leaves/all
// Admin/HR only - return all leave requests
router.get("/all", leaveController.allLeave);

// PUT /api/leaves/:id/approve
// Admin/HR only
router.put("/:id/approve", leaveController.approveLeave);

// PUT /api/leaves/:id/reject
// Admin/HR only
router.put("/:id/reject", leaveController.rejectLeave);

module.exports = router;