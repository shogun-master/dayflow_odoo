const jwt = require("jsonwebtoken");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

/**
 * Pull a JWT out of the request, preferring the httpOnly `jwt` cookie
 * (set by generateToken.js) and falling back to a Bearer Authorization
 * header for non-browser clients (mobile apps, API testing tools).
 *
 * NOTE: reading `req.cookies` requires the `cookie-parser` middleware to
 * be registered in server.js (`app.use(cookieParser())`). It is not
 * currently installed/wired in this repo — see the note in the PR
 * description. Until it is, cookie-based auth will silently fall through
 * to the Bearer-header path only.
 */
const extractToken = (req) => {
  if (req.cookies && req.cookies.jwt) {
    return req.cookies.jwt;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.split(" ")[1];
  }

  return null;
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
 * Usage: router.get("/admin-only", protect, authorizeRoles("Admin"), handler)
 */
const authorizeRoles = (...roles) => {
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

module.exports = { protect, authorizeRoles };
