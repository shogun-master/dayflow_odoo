const asyncHandler = require("../utils/asyncHandler");
const Leave = require("../models/Leave");
const Attendance = require("../models/Attendance");

const LEAVE_TYPES = ["sick", "vacation", "personal", "other"];
const LEAVE_STATUSES = ["pending", "approved", "rejected"];

/**
 * Shape leave document for client response.
 */
const serialize = (doc) => {
  let userPayload = doc.user;
  if (doc.user && typeof doc.user === "object" && doc.user._id) {
    userPayload = {
      id: doc.user._id,
      name: doc.user.name,
      email: doc.user.email,
      employeeId: doc.user.employeeId,
      department: doc.user.department,
      designation: doc.user.designation,
    };
  }

  return {
    id: doc._id,
    user: userPayload,
    type: doc.type,
    startDate: doc.startDate,
    endDate: doc.endDate,
    status: doc.status,
    reason: doc.reason,
    adminComments: doc.adminComments || "",
    reviewedBy: doc.reviewedBy,
    reviewedAt: doc.reviewedAt,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
};

/**
 * @route   POST /api/leave (or /api/leaves)
 * @access  Private (Employee/User)
 */
const createLeave = asyncHandler(async (req, res) => {
  const { type, startDate, endDate, reason } = req.body;

  if (!type || !LEAVE_TYPES.includes(type)) {
    res.status(400);
    throw new Error(`Valid type is required (${LEAVE_TYPES.join(", ")})`);
  }

  if (!startDate || !endDate) {
    res.status(400);
    throw new Error("startDate and endDate are required");
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    res.status(400);
    throw new Error("Invalid start or end date format");
  }

  if (end < start) {
    res.status(422);
    throw new Error("End date must be on or after start date");
  }

  if (!reason || !String(reason).trim()) {
    res.status(400);
    throw new Error("Reason is required");
  }

  const leave = await Leave.create({
    user: req.user._id,
    type,
    startDate: start,
    endDate: end,
    reason: String(reason).trim(),
    status: "pending",
  });

  res.status(201).json({ leave: serialize(leave) });
});

/**
 * @route   GET /api/leave/my (or /api/leaves/my)
 * @access  Private (Employee/User)
 */
const myLeave = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };

  if (req.query.status) {
    if (!LEAVE_STATUSES.includes(req.query.status)) {
      res.status(400);
      throw new Error(`Invalid status filter (${LEAVE_STATUSES.join(", ")})`);
    }
    filter.status = req.query.status;
  }

  const leaves = await Leave.find(filter).sort({ createdAt: -1 }).lean();
  res.status(200).json({ leaves: leaves.map(serialize) });
});

/**
 * @route   GET /api/leave/all (or /api/leaves/all)
 * @access  Private/Admin
 */
const allLeave = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status && LEAVE_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.userId) {
    filter.user = req.query.userId;
  }

  const [leaves, total] = await Promise.all([
    Leave.find(filter)
      .populate("user", "name email employeeId department designation")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Leave.countDocuments(filter),
  ]);

  res.status(200).json({
    leaves: leaves.map(serialize),
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

/**
 * Helper to sync attendance status for approved leave dates.
 */
const syncAttendanceForApprovedLeave = async (userId, startDate, endDate) => {
  const current = new Date(startDate);
  const end = new Date(endDate);

  while (current <= end) {
    const dayStart = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate()));
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    await Attendance.findOneAndUpdate(
      { user: userId, date: { $gte: dayStart, $lt: dayEnd } },
      {
        $setOnInsert: { user: userId, date: dayStart, checkIn: dayStart },
        $set: { status: "leave" },
      },
      { upsert: true, new: true }
    );

    current.setUTCDate(current.getUTCDate() + 1);
  }
};

/**
 * @route   PUT /api/leave/:id/approve
 * @access  Private/Admin
 */
const approveLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);

  if (!leave) {
    res.status(404);
    throw new Error("Leave request not found");
  }

  if (leave.status !== "pending") {
    res.status(409);
    throw new Error(`Only pending leave requests can be approved (current: ${leave.status})`);
  }

  const adminComments = String(req.body.adminComments || "").trim();

  leave.status = "approved";
  leave.adminComments = adminComments;
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();

  await leave.save();

  // Sync attendance records for approved leave date range
  await syncAttendanceForApprovedLeave(leave.user, leave.startDate, leave.endDate);

  res.status(200).json({ leave: serialize(leave) });
});

/**
 * @route   PUT /api/leave/:id/reject
 * @access  Private/Admin
 */
const rejectLeave = asyncHandler(async (req, res) => {
  const adminComments = String(req.body.adminComments || "").trim();

  if (!adminComments) {
    res.status(400);
    throw new Error("Rejection comment is required");
  }

  const leave = await Leave.findById(req.params.id);

  if (!leave) {
    res.status(404);
    throw new Error("Leave request not found");
  }

  if (leave.status !== "pending") {
    res.status(409);
    throw new Error(`Only pending leave requests can be rejected (current: ${leave.status})`);
  }

  leave.status = "rejected";
  leave.adminComments = adminComments;
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();

  await leave.save();

  res.status(200).json({ leave: serialize(leave) });
});

module.exports = { createLeave, myLeave, allLeave, approveLeave, rejectLeave };
