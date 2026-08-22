const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

/**
 * Shape a User document into the safe, client-facing payload returned
 * from register/login. Excludes password automatically since the schema
 * has `select: false` on it, but we're explicit here for clarity and to
 * avoid ever returning the whole Mongoose document as-is.
 */
const toUserResponse = (user) => ({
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
  profilePicture: user.profilePicture,
});

/**
 * @route   POST /api/auth/register
 * @access  Public
 * @desc    Create a new user account. Public registration always creates
 *          an "Employee" — any `role` field sent in the request body is
 *          ignored, never trusted, per Dayflow's data-isolation rules.
 */
const registerUser = asyncHandler(async (req, res) => {
  const { employeeId, name, email, password } = req.body;

  if (!employeeId || !name || !email || !password) {
    res.status(400);
    throw new Error(
      "employeeId, name, email, and password are all required"
    );
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters long");
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  // Check both uniqueness constraints up front so we can return a clear,
  // field-specific message instead of a raw Mongoose duplicate-key error.
  const existingUser = await User.findOne({
    $or: [{ email: normalizedEmail }, { employeeId: employeeId.trim() }],
  });

  if (existingUser) {
    res.status(409);
    if (existingUser.email === normalizedEmail) {
      throw new Error("An account with this email already exists");
    }
    throw new Error("An account with this employee ID already exists");
  }

  const user = await User.create({
    employeeId: employeeId.trim(),
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: "Employee", // hardcoded: public registration can never self-assign a role
  });

  const token = generateToken(res, user._id, user.role);

  res.status(201).json({
    user: toUserResponse(user),
    token,
  });
});

/**
 * @route   POST /api/auth/login
 * @access  Public
 * @desc    Authenticate a user by email + password and issue a JWT.
 */
const authUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  // password has `select: false` on the schema, so it must be explicitly
  // requested here in order to call matchPassword() below.
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password"
  );

  // Intentionally generic message for both "no such user" and "wrong
  // password" so a caller can't use this endpoint to enumerate which
  // emails are registered.
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    res.status(401);
    throw new Error("This account has been deactivated. Contact HR/Admin.");
  }

  const token = generateToken(res, user._id, user.role);

  res.status(200).json({
    user: toUserResponse(user),
    token,
  });
});

/**
 * @route   POST /api/auth/logout
 * @access  Public
 * @desc    Clear the httpOnly auth cookie. Stateless JWTs aren't
 *          server-side revoked here — logout is enforced by the client
 *          discarding the token and the cookie being cleared.
 */
const logoutUser = asyncHandler(async (req, res) => {
  res.cookie("jwt", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    expires: new Date(0),
  });

  res.status(200).json({ message: "Logged out successfully" });
});

module.exports = { registerUser, authUser, logoutUser };
