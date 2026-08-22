/**
 * Wraps an async Express route/controller handler so any rejected promise
 * (including a thrown error inside an `await`) is forwarded to `next(err)`
 * instead of crashing the process with an unhandled rejection.
 *
 * Usage:
 *   router.post("/login", asyncHandler(authController.authUser));
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
