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
});

/**
 * @route   POST /api/auth/register
 * @access  Public
 * @desc    Create a new user account. Public registration always creates
 *          a "user" — any `role` field sent in the request body is
 *          ignored, never trusted, per Dayflow's data-isolation rules.
 */
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error(
      "name, email, and password are all required"
    );
  }

  if (password.length < 8) {
    res.status(400);
    throw new Error("Password must be at least 8 characters long");
  }

  const normalizedEmail = String(email).toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    res.status(409);
    throw new Error("An account with this email already exists");
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: "user", // hardcoded: public registration can never self-assign a role
  });

  const token = generateToken(user._id);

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

  const token = generateToken(user._id);

  res.status(200).json({
    user: toUserResponse(user),
    token,
  });
});

/**
 * @route   POST /api/auth/logout
 * @access  Public
 * @desc    Acknowledge stateless logout; the client discards its JWT.
 */
const logoutUser = asyncHandler(async (req, res) => {
  res.status(200).json({ message: "Logged out successfully" });
});

module.exports = { registerUser, authUser, logoutUser };
