const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

/**
 * Fields a Standard Employee is allowed to change about themselves via
 * PUT /api/users/profile. Anything else present in req.body is silently
 * dropped (not merged, not reported as an error) per Rules.md §2.2.
 */
const EMPLOYEE_EDITABLE_FIELDS = ["phone", "address", "profilePictureUrl"];

/**
 * Fields an Admin is allowed to change on any user via PUT /api/users/:id.
 * NOTE: `password` is intentionally excluded even though it "belongs" to
 * the user, because this route updates via `findByIdAndUpdate`, which
 * bypasses the User model's `pre("save")` hashing hook.
 */
const ADMIN_EDITABLE_FIELDS = [
  "name",
  "email",
  "employeeId",
  "phone",
  "address",
  "designation",
  "department",
  "role",
  "isActive",
  "isVerified",
  "profilePictureUrl",
];

/**
 * Shapes a User document into a safe, client-facing profile payload.
 */
const buildProfileResponse = (user) => ({
  id: user._id,
  employeeId: user.employeeId,
  name: user.name,
  email: user.email,
  role: user.role,
  isVerified: user.isVerified,
  isActive: user.isActive,
  phone: user.phone,
  address: user.address,
  designation: user.designation,
  department: user.department,
  profilePictureUrl: user.profilePictureUrl,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * Escapes user-supplied text before it's dropped into a `RegExp`.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Picks only the keys in `allowedFields` that are actually present on `source`.
 */
const pickAllowedFields = (source, allowedFields) => {
  const picked = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field)) {
      picked[field] = source[field];
    }
  }
  return picked;
};

/**
 * @route   GET /api/users/profile
 * @access  Private (any authenticated user)
 * @desc    Return the caller's own profile.
 */
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({ user: buildProfileResponse(user) });
});

/**
 * @route   PUT /api/users/profile
 * @access  Private (any authenticated user)
 * @desc    Self-service profile update for Standard Employees.
 */
const updateUserProfile = asyncHandler(async (req, res) => {
  const updates = pickAllowedFields(req.body, EMPLOYEE_EDITABLE_FIELDS);

  if (Object.keys(updates).length === 0) {
    res.status(400);
    throw new Error(
      `No updatable fields provided. Allowed fields: ${EMPLOYEE_EDITABLE_FIELDS.join(
        ", "
      )}`
    );
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true, context: "query" }
  );

  if (!updatedUser) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({ user: buildProfileResponse(updatedUser) });
});

/**
 * @route   PUT /api/users/:id
 * @access  Private/Admin
 * @desc    Full-record update of any user, for Admins only.
 */
const updateUserByAdmin = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin") {
    res.status(403);
    throw new Error("Forbidden: only Admins can update other users");
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error("Invalid user id");
  }

  const updates = pickAllowedFields(req.body, ADMIN_EDITABLE_FIELDS);
  delete updates.password;

  if (Object.keys(updates).length === 0) {
    res.status(400);
    throw new Error(
      `No updatable fields provided. Allowed fields: ${ADMIN_EDITABLE_FIELDS.join(
        ", "
      )}`
    );
  }

  if (updates.email) {
    updates.email = String(updates.email).toLowerCase().trim();
  }
  if (updates.employeeId) {
    updates.employeeId = String(updates.employeeId).trim();
  }

  if (updates.email || updates.employeeId) {
    const conflict = await User.findOne({
      _id: { $ne: id },
      $or: [
        ...(updates.email ? [{ email: updates.email }] : []),
        ...(updates.employeeId ? [{ employeeId: updates.employeeId }] : []),
      ],
    });

    if (conflict) {
      res.status(409);
      throw new Error(
        conflict.email === updates.email
          ? "Another account with this email already exists"
          : "Another account with this employee ID already exists"
      );
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    id,
    { $set: updates },
    { new: true, runValidators: true, context: "query" }
  );

  if (!updatedUser) {
    res.status(404);
    throw new Error("User not found");
  }

  res.status(200).json({ user: buildProfileResponse(updatedUser) });
});

/**
 * @route   GET /api/users/
 * @access  Private/Admin
 * @desc    Paginated, filterable list of all users. Admin-only.
 */
const getEmployeesList = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin") {
    res.status(403);
    throw new Error("Forbidden: only Admins can list users");
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.role && ["user", "admin"].includes(req.query.role)) {
    filter.role = req.query.role;
  }

  if (req.query.isActive === "true" || req.query.isActive === "false") {
    filter.isActive = req.query.isActive === "true";
  }

  if (req.query.search) {
    const searchRegex = new RegExp(escapeRegex(String(req.query.search).trim()), "i");
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { employeeId: searchRegex },
    ];
  }

  const [users, totalCount] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    users: users.map(buildProfileResponse),
    page,
    limit,
    totalCount,
    totalPages: Math.max(Math.ceil(totalCount / limit), 1),
  });
});

/**
 * @route   POST /api/users/
 * @access  Private/Admin
 * @desc    Create a new employee account directly by Admin.
 */
const createEmployeeByAdmin = asyncHandler(async (req, res) => {
  if (req.user.role !== "admin") {
    res.status(403);
    throw new Error("Forbidden: only Admins can create new employees");
  }

  const { name, email, password, role, employeeId, phone, address, designation, department } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error("Name, email, and password are required");
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters long");
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const trimmedEmployeeId = employeeId ? String(employeeId).trim() : undefined;

  const existingUser = await User.findOne({
    $or: [
      { email: normalizedEmail },
      ...(trimmedEmployeeId ? [{ employeeId: trimmedEmployeeId }] : []),
    ],
  });

  if (existingUser) {
    res.status(409);
    throw new Error(
      existingUser.email === normalizedEmail
        ? "An account with this email already exists"
        : "An account with this employee ID already exists"
    );
  }

  const newUser = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: role && ["user", "admin"].includes(role) ? role : "user",
    employeeId: trimmedEmployeeId,
    phone: phone ? String(phone).trim() : "",
    address: address ? String(address).trim() : "",
    designation: designation ? String(designation).trim() : "",
    department: department ? String(department).trim() : "",
    isVerified: true,
    isActive: true,
  });

  res.status(201).json({ user: buildProfileResponse(newUser) });
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  updateUserByAdmin,
  getEmployeesList,
  createEmployeeByAdmin,
};
