# Dayflow HRMS — Rules.md (AI & Developer Coding Directives)

Binding guidance for any AI agent or developer writing code into the `dayflow_odoo-main` repository. Where a feature request conflicts with this document, this document wins. Where a rule references a specific file, that file already exists in the repo — extend it, don't create a parallel one.

## 1. Coding Rules & Standards

### 1.1 Module system consistency
- The `server/` codebase is CommonJS (`require`/`module.exports`) everywhere except `config/db.js`, which is currently ESM and is a bug (see `Architecture.md §5.2`). **Fix `db.js` to CommonJS** to match the rest of the server rather than converting the rest of the server to ESM — the latter is a much larger, riskier change for no functional benefit at this stage.
- The `client/` codebase is ESM (Vite default, `"type": "module"` in `client/package.json`). Keep it that way; don't introduce `require()` in client code.

### 1.2 Mongoose validation patterns
- Every field that has a business-meaning constraint gets it in the schema, not just in controller-level `if` checks: `required`, `enum`, `unique`, and custom validators (e.g., `endDate >= startDate` on `Leave`) belong on the schema so they're enforced no matter which code path writes the document.
- Use Mongoose's built-in error (`ValidationError`, `CastError`, duplicate-key `11000`) and translate them to clean `400`/`409` responses in a shared error-mapping step inside `errorMiddleware.js` — don't let raw Mongoose error objects/messages leak to the client as-is.
- Any field that must never be trusted from client input on update (`role`, `netPay`, `status` on `Leave` outside the approve/reject controller path) must be **excluded via an explicit allow-list** in the controller before the Mongoose `.update()`/`.save()` call — not merely "the frontend doesn't show a field for it."

### 1.3 Async/await error handling
- Every controller function is `async` and every database/await call is wrapped so thrown errors reach `next(err)` and flow into `errorMiddleware.js` — never let an unhandled promise rejection crash the process.
- Prefer a small `asyncHandler` wrapper utility (add to `server/utils/`) over repeating `try { ... } catch (err) { next(err) }` in every controller function:
  ```javascript
  // server/utils/asyncHandler.js
  const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next);
  module.exports = asyncHandler;
  ```
  All controller exports should be wrapped with this once introduced, for consistency — don't mix wrapped and manually-try/caught handlers in the same file.

### 1.4 JWT validation middleware usage
- `authMiddleware.js`'s `protect` must: read the `Authorization` header, reject (`401`) if missing or malformed (`Bearer <token>` format), verify with `jsonwebtoken.verify(token, process.env.JWT_SECRET)`, look up the user by the decoded id, reject (`401`) if the user no longer exists or `isActive: false`, and attach the full user document (minus `password`) to `req.user`.
- `authorize(...roles)` must run **after** `protect` on every route that uses it (compose as `router.get("/path", protect, authorize("admin"), controllerFn)`), and must check `req.user.role` against the allowed list, returning `403` (not `401` — the user *is* authenticated, just not permitted) on mismatch.
- Every new protected route must specify both middlewares explicitly in the route definition — no route should rely on a global `app.use(protect)` covering it implicitly, because that makes it too easy to accidentally leave a route unprotected when middleware ordering changes.

## 2. Security Directives (Hardened Data Isolation)

These are non-negotiable. An AI agent must refuse to implement a feature that violates them and should flag the conflict instead of quietly complying.

1. **Employees cannot access peer data.** Every "my" endpoint (`/api/attendance/my`, `/api/leave/my`, `/api/payroll/my`, `/api/users/profile`) must build its Mongoose query with `{ user: req.user._id }` (or `{ user: req.user.id }`) taken from the verified JWT payload — never from `req.params`, `req.query`, or `req.body`. Fetch-then-filter-in-JS is a violation, not just a style preference: it risks over-fetching from MongoDB and shipping the wrong data if a later refactor drops the filter step.
2. **Employees cannot mutate salary fields.** `UserController.updateProfile` (the `role: "user"` path of `PUT /api/users/profile`) must allow-list exactly `phone`, `address`, `profilePictureUrl` (once added per `Architecture.md §3.1`). Any other key present in `req.body` — including `role`, `email`, `isActive`, or any future job/salary field on `User` — is dropped, not silently accepted and not merged into the update.
3. **Employees cannot override admin leave decisions.** There is no route, at any point in the build, where a non-admin token can call `PUT /api/leave/:id/approve` or `/reject`. The `authorize("admin")` middleware is the enforcement point; the controller itself should also re-check `req.user.role === "admin"` as defense-in-depth in case the route is ever reached through a different composition.
4. **Employees cannot self-elevate.** Public `POST /api/auth/register` must hardcode `role: "user"` server-side regardless of what the request body contains. If a `role` key is present in the body of a public registration request, it is ignored, not validated-and-accepted.
5. **Payroll aggregates are Admin-only.** No endpoint reachable by `role: "user"` may return `netPay`, `basicSalary`, `allowances`, or `deductions` for any user other than `req.user.id`, including in any future "team stats" or "department average" feature. If such a feature is requested, it must be built as an Admin-only endpoint that returns pre-aggregated numbers (e.g., a department average) rather than exposing individual employee payroll rows to non-admins.
6. **Leave `reason` and future `adminComments` are sensitive free text.** Never surface another employee's leave `reason` to a non-admin user, including in any "who's out this week" org-wide calendar feature — that feature should show name + date range + status only, not the reason field, to non-admins.

## 3. DOs and DON'Ts

### 3.1 Frontend service calls (`client/src/services/*.js`)
- **DO** keep each service file focused on one backend resource, matching the existing split (`authService`, `userService`, `attendanceService`, `leaveService`, `payrollService`) — don't add a generic catch-all `apiService.js`.
- **DO** have every service function call through the shared `api` Axios instance (`services/api.js`), never construct a raw `fetch()`/`axios.get()` with a hardcoded URL in a page component.
- **DO** attach the JWT to `api.js` via an Axios request interceptor reading from `AuthContext`/wherever the token is persisted, so every service function automatically sends `Authorization: Bearer <token>` without each service function repeating that logic.
- **DON'T** put business logic (e.g., computing attendance status, checking date overlaps) in service files — they should be a thin transport layer that returns the API's response data, with any client-side derived UI logic living in the page/component that consumes it.
- **DON'T** let a service function silently swallow an error and return a stub value (`{}`, `[]`) — that pattern exists now only because the functions are placeholders; once real, errors must propagate (throw or return a discriminated result) so pages can show error states.

### 3.2 Route guarding (`AppRoutes.jsx`)
- **DO** wrap every `/admin/*` route element in a guard component (e.g., `<RequireRole role="admin">...</RequireRole>`) that reads from `AuthContext` and redirects to `/login` (unauthenticated) or an "unauthorized" view (wrong role) rather than rendering the page.
- **DO** wrap every `/employee/*` and `/admin/*` route in a general `<RequireAuth>` guard even before the role-specific guard, so an unauthenticated user is redirected regardless of which section they hit.
- **DON'T** treat client-side route guarding as a security boundary — it exists purely so a logged-out or wrong-role user doesn't see a broken/empty page. The real enforcement is always the `protect`/`authorize` middleware on the API. A determined user bypassing the frontend guard must still get `401`/`403` from every API call.
- **DON'T** hardcode role strings (`"admin"`, `"user"`) inconsistently across `AppRoutes.jsx`, `AuthContext.jsx`, and backend `authorize()` calls — reference a single shared constant (e.g., a small `roles.js` constants file on each side) so a typo in one place can't silently create a hole.

### 3.3 Context management (`AuthContext.jsx`)
- **DO** make `AuthContext` the single place that reads/writes the persisted auth token (e.g., `localStorage` or an httpOnly-cookie-based approach — pick one explicitly and document it, since the current stub does neither) and exposes `user`, `token`, `isAuthenticated`, `login(credentials)`, `logout()`, and a `loading`/`initializing` flag for the initial "check if already logged in" phase on app load.
- **DO** have `login()` in `AuthContext` call `authService.login()`, store the result, and let calling components (e.g., `Login.jsx`) handle navigation — don't have the service or context itself do the `navigate()` call, to keep concerns separated.
- **DON'T** store the decoded JWT payload as the source of truth for `user.role` on the client without also trusting the backend's `authorize()` check — the client-side role is for UI rendering only, as stated in §3.2.
- **DON'T** let multiple components independently call `userService.getCurrentUser()` and store their own local copies of the user object — `AuthContext` owns that state; components consume it via `useAuth()`.

### 3.4 Database querying (controllers/models)
- **DO** use `.select("-password")` (or an equivalent projection) on every query that returns a `User` document or embeds one, so hashed passwords never appear in an API response even indirectly (e.g., a leave request's populated `user` field).
- **DO** use `.populate()` deliberately and narrowly (e.g., `.populate("user", "name email")`) rather than populating full `User` documents into `Attendance`/`Leave`/`Payroll` responses.
- **DON'T** run unbounded `Model.find({})` queries on `Attendance`, `Leave`, or `Payroll` for the `/all` Admin endpoints without pagination (`.skip()`/`.limit()`) once real data volume exists — even in early development, always write these with pagination support from the start rather than retrofitting later.
- **DON'T** perform multiple sequential awaited queries where a single query with the right filter would do (e.g., don't fetch all of a user's `Attendance` and filter by date range in JavaScript — pass the date range into the Mongoose query).

## 4. Change-Review Checklist (for every PR touching auth, HR, or payroll data)

- [ ] New/changed route has both `protect` and (if Admin-only) `authorize("admin")` explicitly composed in the route definition.
- [ ] Self-scoped controller logic derives the target user from `req.user`, never from client-supplied `userId`/`id` in body or params.
- [ ] Any new Employee-editable field on `User` is added to the `updateProfile` allow-list — and only there, not to the Admin-only update path's restrictions.
- [ ] Sensitive fields (`password`, another user's `netPay`/`reason`) are excluded via `.select()`/response shaping before the response leaves the controller.
- [ ] New Mongoose fields with business constraints have `required`/`enum`/validators on the schema itself, not only in the controller.
- [ ] Errors are passed to `next(err)` (or thrown inside an `asyncHandler`-wrapped function) rather than causing an unhandled rejection.
- [ ] No hardcoded `MONGO_URI`, `JWT_SECRET`, or other `.env.example`-listed value committed anywhere in code.
- [ ] If the change touches `server.js` route mounting, the mounted path matches what the corresponding frontend service file (`services/*.js`) actually calls — see the `/api/leave` vs `/api/leaves` mismatch flagged in `Architecture.md §4`.
