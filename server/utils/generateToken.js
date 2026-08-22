const jwt = require("jsonwebtoken");

const THIRTY_DAYS_IN_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Sign a JWT for an authenticated user, set it as an HTTP-only cookie on
 * the response, and also return the raw token — useful for clients that
 * can't rely on cookies (e.g. a future mobile app hitting the same API
 * and storing the token itself to send as an Authorization header).
 *
 * @param {import("express").Response} res - Express response object.
 * @param {string} userId - Mongoose ObjectId (as string) of the User.
 * @param {"Employee"|"Admin"} role - Role claim, mirrors User.role.
 * @returns {string} The signed JWT.
 */
const generateToken = (res, userId, role) => {
  if (!process.env.JWT_SECRET) {
    throw new Error(
      "JWT_SECRET is not set. Refusing to sign a token without it."
    );
  }

  const token = jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });

  res.cookie("jwt", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
    maxAge: THIRTY_DAYS_IN_MS,
  });

  return token;
};

module.exports = generateToken;
