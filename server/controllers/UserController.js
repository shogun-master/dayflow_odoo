const mongoose = require("mongoose");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

/**
 * Fields a Standard Employee is allowed to change about themselves via
 * PUT /api/users/profile. Anything else present in req.body is silently
 * dropped (not merged, not reported as an error) per Rules.md §2.2.
 */
const EMPLOYEE_EDITABLE_FIELDS = ["phone", "address", "profilePicture"];

/**
 * Fields an Admin is allowed to change on any user via PUT /api/users/:id.
 * NOTE: `password` is intentionally excluded even though it "belongs" to
 * the user, because this route updates via `findByIdAndUpdate`, which
 * bypasses the User model's `pre("save")` hashing hook. Accepting a raw
 * password here would persist it unhashed. Password resets must go
 * through a dedicated, `.save()`-based endpoint (out of scope here).
 */
const ADMIN_EDITABLE_FIELDS = [
  "name",
  "email",
  "employeeId",
  "phone",
  "address",
  "jobTitle",
  "department",
  "salary",
  "role",
  "isActive",
  "isVerified",
  "profilePicture",
];

/**
 * Shapes a User document into a safe, client-facing profile payload.
 * Relies on the fact that `password` has `select: false` on the schema,
 * but we still build an explicit allow-list rather than spreading the
 * document, so a future schema field can't leak by accident.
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
  jobTitle: user.jobTitle,
  department: user.department,
  salary: user.salary,
  profilePicture: user.profilePicture,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

/**
 * Escapes user-supplied text before it's dropped into a `RegExp`, so the
 * admin "search" query param on getEmployeesList can't be used to build
 * an arbitrary/expensive regex.
 */
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Picks only the keys in `allowedFields` that are actually present on
 * `source`, so untouched fields are never included in the $set (and
 * therefore can't be accidentally cleared).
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
 * @desc    Return the caller's own profile. The target user is derived
 *          exclusively from the verified JWT (`req.user`, set by
 *          `protect`) — never from a client-supplied id — so an
 *          employee can never fetch another employee's profile through
 *          this endpoint.
 */
const getUserProfile = asyncHandler(async (req, res) => {
  // req.user is already the full (password-less) document attached by
  // `protect`, but we re-fetch so the response reflects the latest data
  // even if something upstream mutated req.user in-memory.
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
 * @desc    Self-service profile update for Standard Employees (and
 *          Admins editing their own profile through the same "my
 *          profile" surface). Only `phone`, `address`, and
 *          `profilePicture` can be changed here — `salary`, `jobTitle`,
 *          `role`, and `email` are never accepted, regardless of what
 *          the request body contains. Admins who need to edit another
 *          user's full record use `updateUserByAdmin` via
 *          PUT /api/users/:id instead.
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
 * @desc    Full-record update of any user, for Admins only. The route is
 *          additionally locked down by `authorizeRoles("Admin")`, and we
 *          re-check `req.user.role === "Admin"` here as defense-in-depth
 *          in case this controller is ever reached through a different
 *          route composition. `:id` (never req.body) determines the
 *          target user.
 */
const updateUserByAdmin = asyncHandler(async (req, res) => {
  if (req.user.role !== "Admin") {
    res.status(403);
    throw new Error("Forbidden: only Admins can update other users");
  }

  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400);
    throw new Error("Invalid user id");
  }

  const updates = pickAllowedFields(req.body, ADMIN_EDITABLE_FIELDS);
  // Belt-and-braces: even if "password" were ever added to the allow-list
  // by mistake, strip it before it can reach the update.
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

  // Pre-check uniqueness for email/employeeId so we return a clean 409
  // instead of a raw Mongoose E11000 duplicate-key error bubbling up to
  // the generic error handler.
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
 * @desc    Paginated, filterable list of all users. Admin-only. Supports
 *          `page`, `limit`, `role`, `isActive`, and a `search` term
 *          matched against name/email/employeeId.
 */
const getEmployeesList = asyncHandler(async (req, res) => {
  if (req.user.role !== "Admin") {
    res.status(403);
    throw new Error("Forbidden: only Admins can list users");
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};

  if (req.query.role && ["Employee", "Admin"].includes(req.query.role)) {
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

module.exports = {
  getUserProfile,
  updateUserProfile,
  updateUserByAdmin,
  getEmployeesList,
};
