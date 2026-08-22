const asyncHandler = require("../utils/asyncHandler");
const Attendance = require("../models/Attendance");

/**
 * Returns normalized UTC start and end bounds for a given date value (default: today).
 */
const dayRange = (value = new Date()) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
};

/**
 * Shape attendance record for API JSON output.
 */
const serialize = (record) => {
  let userPayload = record.user;
  if (record.user && typeof record.user === "object" && record.user._id) {
    userPayload = {
      id: record.user._id,
      name: record.user.name,
      email: record.user.email,
      employeeId: record.user.employeeId,
      department: record.user.department,
      designation: record.user.designation,
    };
  }

  return {
    id: record._id,
    user: userPayload,
    date: record.date,
    checkIn: record.checkIn,
    checkOut: record.checkOut,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
};

/**
 * Determines date filtering window based on view parameter or single date.
 */
const windowFromQuery = (query) => {
  if (query.view === "weekly") {
    const todayRange = dayRange();
    const end = todayRange.end;
    const start = new Date(todayRange.start);
    start.setUTCDate(start.getUTCDate() - 6);
    return { start, end };
  }
  return query.date ? dayRange(query.date) : null;
};

/**
 * @route   POST /api/attendance/check-in
 * @access  Private (Employee/User)
 */
const checkIn = asyncHandler(async (req, res) => {
  const range = dayRange();
  const now = new Date();

  // Check if an attendance record for today already exists
  const existingRecord = await Attendance.findOne({
    user: req.user._id,
    date: { $gte: range.start, $lt: range.end },
  });

  if (existingRecord) {
    res.status(409);
    throw new Error("Already checked in today");
  }

  try {
    const record = await Attendance.create({
      user: req.user._id,
      date: range.start,
      checkIn: now,
      status: "present",
    });

    res.status(201).json({ attendance: serialize(record) });
  } catch (error) {
    if (error.code === 11000) {
      res.status(409);
      throw new Error("Already checked in today");
    }
    throw error;
  }
});

/**
 * @route   PUT /api/attendance/check-out
 * @access  Private (Employee/User)
 */
const checkOut = asyncHandler(async (req, res) => {
  const range = dayRange();
  const now = new Date();

  const record = await Attendance.findOne({
    user: req.user._id,
    date: { $gte: range.start, $lt: range.end },
  });

  if (!record) {
    res.status(400);
    throw new Error("Check-in is required before check-out");
  }

  if (record.checkOut) {
    res.status(409);
    throw new Error("Already checked out today");
  }

  record.checkOut = now;

  // Status calculation: if total work hours < 4 hours, set to half_day
  const diffHours = (now.getTime() - new Date(record.checkIn).getTime()) / (1000 * 60 * 60);
  if (diffHours < 4) {
    record.status = "half_day";
  }

  await record.save();
  res.status(200).json({ attendance: serialize(record) });
});

/**
 * @route   GET /api/attendance/my
 * @access  Private (Employee/User)
 */
const myAttendance = asyncHandler(async (req, res) => {
  const range = windowFromQuery(req.query);

  if (req.query.date && !range) {
    res.status(400);
    throw new Error("Provided date is invalid");
  }

  const filter = { user: req.user._id };
  if (range) {
    filter.date = { $gte: range.start, $lt: range.end };
  }

  const records = await Attendance.find(filter).sort({ date: -1 }).lean();
  res.status(200).json({ records: records.map(serialize) });
});

/**
 * @route   GET /api/attendance/all
 * @access  Private/Admin
 */
const allAttendance = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.userId) {
    filter.user = req.query.userId;
  }

  const range = windowFromQuery(req.query);
  if (req.query.date && !range) {
    res.status(400);
    throw new Error("Provided date is invalid");
  }
  if (range) {
    filter.date = { $gte: range.start, $lt: range.end };
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate("user", "name email employeeId department designation")
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Attendance.countDocuments(filter),
  ]);

  res.status(200).json({
    records: records.map(serialize),
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

module.exports = { checkIn, checkOut, myAttendance, allAttendance };
