const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== "string") {
    return null;
  }

  const match = /^Bearer\s+([^\s]+)$/.exec(authHeader);
  return match ? match[1] : null;
};

/**
 * Verifies the incoming JWT and attaches the corresponding User document
 * (minus password, thanks to the schema's `select: false` on that field)
 * to `req.user`. Must run before any route-specific authorization check.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token provided");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    res.status(401);
    if (error.name === "TokenExpiredError") {
      throw new Error("Not authorized, session expired. Please log in again.");
    }
    throw new Error("Not authorized, invalid token");
  }

  const user = await User.findById(decoded.id);

  if (!user) {
    res.status(401);
    throw new Error("Not authorized, user no longer exists");
  }

  if (!user.isActive) {
    res.status(401);
    throw new Error("Not authorized, account has been deactivated");
  }

  req.user = user;
  next();
});

/**
 * Restricts a route to one or more roles. Must run after `protect`, since
 * it relies on `req.user` already being populated.
 *
 * Usage: router.get("/admin-only", protect, authorize("admin"), handler)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error("Not authorized, no authenticated user on request"));
    }

    if (!roles.includes(req.user.role)) {
      res.status(403);
      return next(
        new Error(
          `Forbidden: role '${req.user.role}' is not permitted to access this resource`
        )
      );
    }

    next();
  };
};

module.exports = { protect, authorize };
