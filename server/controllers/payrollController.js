const asyncHandler = require("../utils/asyncHandler");
const Payroll = require("../models/Payroll");
const User = require("../models/User");
const mongoose = require("mongoose");

/**
 * Shape payroll record for API output.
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
    month: record.month,
    basicSalary: record.basicSalary,
    allowances: record.allowances,
    deductions: record.deductions,
    netPay: record.netPay,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
};

/**
 * @route   GET /api/payroll/my
 * @access  Private (Employee/User)
 * @desc    Fetch current employee's payroll records (most recent first).
 */
const myPayroll = asyncHandler(async (req, res) => {
  const records = await Payroll.find({ user: req.user._id }).sort({ month: -1 }).lean();
  res.status(200).json({ records: records.map(serialize) });
});

/**
 * @route   GET /api/payroll/all
 * @access  Private/Admin
 * @desc    Paginated, filterable org-wide payroll records.
 */
const allPayroll = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.month) {
    filter.month = String(req.query.month).trim();
  }

  const [records, total] = await Promise.all([
    Payroll.find(filter)
      .populate("user", "name email employeeId department designation")
      .sort({ month: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Payroll.countDocuments(filter),
  ]);

  res.status(200).json({
    records: records.map(serialize),
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

/**
 * @route   GET /api/payroll/:userId
 * @access  Private/Admin
 * @desc    Fetch specific user's payroll records.
 */
const getPayrollByUserId = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    res.status(400);
    throw new Error("Invalid user ID");
  }

  const records = await Payroll.find({ user: userId }).sort({ month: -1 }).lean();
  res.status(200).json({ records: records.map(serialize) });
});

/**
 * @route   PUT /api/payroll/:userId
 * @access  Private/Admin
 * @desc    Create or update payroll for user for a specific month. Server computes netPay!
 */
const updatePayroll = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    res.status(400);
    throw new Error("Invalid user ID");
  }

  const userExists = await User.findById(userId);
  if (!userExists) {
    res.status(404);
    throw new Error("User not found");
  }

  const { month, basicSalary, allowances = 0, deductions = 0 } = req.body;

  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    res.status(400);
    throw new Error("Month is required in YYYY-MM format (e.g. 2026-08)");
  }

  const basic = Number(basicSalary);
  const allowance = Number(allowances);
  const deduction = Number(deductions);

  if ([basic, allowance, deduction].some((val) => !Number.isFinite(val) || val < 0)) {
    res.status(400);
    throw new Error("basicSalary, allowances, and deductions must be non-negative numbers");
  }

  // Server-side calculation of netPay: basic + allowances - deductions
  const computedNetPay = basic + allowance - deduction;

  const record = await Payroll.findOneAndUpdate(
    { user: userId, month },
    {
      $set: {
        basicSalary: basic,
        allowances: allowance,
        deductions: deduction,
        netPay: computedNetPay,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({ payroll: serialize(record) });
});

module.exports = { myPayroll, allPayroll, getPayrollByUserId, updatePayroll };
