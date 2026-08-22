# Dayflow HRMS — Phases.md (Modular Build Roadmap)

This roadmap starts from the repository's **actual current state** — a structural scaffold with stubbed controllers, inline stub route handlers not wired to controllers, and known blocking bugs (`Architecture.md §5`). Each phase must pass its acceptance checklist, verified with real API calls (curl/Postman/Thunder Client), before the next phase begins.

---

## Phase 1: Authentication & Express/Mongoose Setup

### Scope
- Fix the blocking structural issues from `Architecture.md §5` first — nothing else can be reliably tested until these are resolved:
  - Rename `server/routes/UserRoutes.js` → `server/routes/userRoutes.js` (or fix the `require` casing to match, but standardize on lowercase to match sibling files).
  - Convert `server/config/db.js` to CommonJS and call `connectDB()` from `server.js` at startup, before `app.listen()`.
  - Fix `client/src/main.jsx` to import `createRoot` from `"react-dom/client"`.
  - Fix or relocate the `"./index.css"` import in `AppRoutes.jsx`.
  - Remove `server/server_output.txt` from the repo and add a log-file pattern to `.gitignore`.
- Wire `server/routes/*.js` to call into `server/controllers/*.js` instead of inline stub handlers.
- Implement `User.js` pre-save bcrypt hashing hook.
- Implement `authController.register` and `authController.login` for real, including the hardcoded `role: "user"` on public registration (`Rules.md §2.4`).
- Implement `utils/generateToken.js` using `jsonwebtoken.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" })`.
- Implement `authMiddleware.js`'s `protect` and `authorize(...roles)` for real, per `Rules.md §1.4`.
- Add `server/utils/asyncHandler.js` and adopt it across implemented controllers.
- Frontend: implement `AuthContext.jsx` (token persistence, `login()`, `logout()`, `isAuthenticated`), implement `authService.js`'s `login()`/`register()` to call the real API, build out `Login.jsx` and `Register.jsx` forms, and add an Axios request interceptor in `api.js` attaching the bearer token.
- Add basic `<RequireAuth>` route guard component and apply it to all `/employee/*` and `/admin/*` routes in `AppRoutes.jsx` (role-specific guarding comes in Phase 2 once profiles/roles are fully wired end-to-end).

### Deliverables
- A running server that successfully connects to MongoDB on boot.
- A running client that mounts without error and can navigate to `/login` and `/register`.
- Real `POST /api/auth/register` and `POST /api/auth/login` endpoints backed by MongoDB.

### Acceptance Criteria / API Testing Steps
- [ ] `npm run dev` from root starts both client and server without the `EADDRINUSE`/module-resolution/import errors previously present.
- [ ] Server console confirms MongoDB connection on startup (no more "database never connected" gap).
- [ ] `POST /api/auth/register` with `{ name, email, password }` creates a `User` document with a bcrypt-hashed password (verify directly in MongoDB — the stored value must not equal the plaintext) and `role: "user"` regardless of any `role` field sent in the request body.
- [ ] `POST /api/auth/register` with a duplicate `email` returns `409`/`400`, not a raw Mongoose duplicate-key stack trace.
- [ ] `POST /api/auth/login` with correct credentials returns a real JWT (verify it decodes with `process.env.JWT_SECRET` and contains an `id` and an expiry).
- [ ] `POST /api/auth/login` with incorrect password or nonexistent email returns `401` with a generic message (does not reveal which field was wrong).
- [ ] A request to a `protect`-guarded test route with no `Authorization` header returns `401`.
- [ ] A request to a `protect`-guarded test route with a malformed/expired token returns `401`.
- [ ] A request to an `authorize("admin")`-guarded test route using a valid `role: "user"` token returns `403`.
- [ ] Client: submitting the `Login.jsx` form with valid credentials populates `AuthContext`'s `user`/`token` and redirects appropriately; refreshing the page preserves the session (token persistence works).

---

## Phase 2: User Profiles & Role Authorization

### Scope
- Extend the `User` model per `Architecture.md §3.1` (`phone`, `address`, `profilePictureUrl`, `designation`, `department`, `employeeId`, `isVerified`/`verificationToken` if email verification is in scope for this build).
- Implement `UserController.getProfile` (self, via `req.user`) and `updateProfile` (self, allow-listed fields only per `Rules.md §2.2`).
- Add and implement Admin-only `getAllUsers`, `getUserById`, `updateUserById` in `UserController.js`, with corresponding routes in `userRoutes.js` guarded by `authorize("admin")`.
- Add an Admin employee-provisioning path (Admin-created accounts, or Admin editing `role`/`isActive` on an existing self-registered account).
- Frontend: build out `Profile.jsx` (self-view/edit, allow-listed fields), `Employees.jsx` (Admin list/search/edit), implement `userService.js` functions for real, and add role-specific route guarding (`<RequireRole role="admin">`) to `/admin/*` routes now that `role` is reliably available from a real login response.
- Build out `EmployeeLayout.jsx` and `AdminLayout.jsx` with real navigation (sidebar/top bar) replacing the current bare `<div>{children}</div>` passthrough, linking to each role's page set.

### Deliverables
- Full profile read/edit flow respecting the permission matrix in `PRD.md §4`.
- Admin employee management screen backed by real data.
- Both dashboards' shells navigable with role-appropriate links (dashboard content itself is filled in progressively as later phases add attendance/leave/payroll data).

### Acceptance Criteria / API Testing Steps
- [ ] `GET /api/users/profile` with a valid Employee token returns that user's own document (no `password` field present in the response).
- [ ] `PUT /api/users/profile` as Employee with `{ phone, address, profilePictureUrl }` updates successfully.
- [ ] `PUT /api/users/profile` as Employee attempting to set `{ role: "admin" }` or `{ designation: "CTO" }` either ignores those keys (field is unchanged) or returns `400` — confirm which behavior was chosen and that it's consistent, then verify in the DB that the field truly did not change.
- [ ] `GET /api/users` as Employee token returns `403`.
- [ ] `GET /api/users` as Admin token returns a paginated list of all users.
- [ ] `GET /api/users/:id` as Employee (even for their own `:id`) either redirects to the `/profile` self-route pattern or is intentionally disallowed — decide and enforce one behavior; don't leave it accidentally working.
- [ ] `PUT /api/users/:id` as Admin can change another user's `designation`, `department`, `role`, and `isActive`.
- [ ] Setting `isActive: false` via Admin, then attempting `POST /api/auth/login` as that user, returns `401`.
- [ ] Frontend: an Employee-role logged-in session visiting `/admin/employees` directly by URL is redirected/blocked by the route guard, and the underlying API call (if attempted) independently returns `403`.

---

## Phase 3: Daily Check-In/Out & Attendance Tracking Engine

### Scope
- Resolve the `Attendance.status` design decision from `Architecture.md §3.2` (derived vs. stored) and implement it consistently.
- Add the compound unique index `{ user: 1, date: 1 }` on `Attendance` to prevent duplicate check-ins at the database level, backing up the application-level check.
- Implement `attendanceController.logAttendance` split into check-in and check-out behavior (or two distinct exported functions) and `getAttendanceRecords` with self-scoped (`/my`) and org-scoped (`/all`, Admin-only) variants, both supporting `?view=daily|weekly` and date filtering.
- Wire `attendanceRoutes.js` to the real controller functions with correct `protect`/`authorize` composition.
- Frontend: implement `attendanceService.js` for real; build `Attendance.jsx` (Employee: check-in/out button + daily/weekly self view) and `AdminAttendance.jsx` (Master Attendance grid, filterable by employee/date).

### Deliverables
- Working check-in/check-out with duplicate-prevention.
- Self-scoped and org-scoped attendance views, both functioning against real data.

### Acceptance Criteria / API Testing Steps
- [ ] `POST /api/attendance/check-in` as an Employee creates today's record with a `checkIn` timestamp.
- [ ] A second `POST /api/attendance/check-in` the same day for the same user returns `409` (verify both the application check and that the unique index would also reject it at the DB level).
- [ ] `PUT /api/attendance/check-out` sets `checkOut` on today's existing record; calling it before any check-in returns an appropriate error (e.g., `400`).
- [ ] `GET /api/attendance/my?view=daily&date=<today>` returns only the requesting user's record for that date.
- [ ] `GET /api/attendance/my?view=weekly` returns a correctly bounded 7-day window of the requesting user's records only.
- [ ] `GET /api/attendance/all` as Employee token returns `403`.
- [ ] `GET /api/attendance/all?userId=<other user>` as Admin token returns that user's records; confirm an Employee token cannot reach this endpoint at all (not even for their own `userId` — they must use `/my`).
- [ ] Status values returned (however computed) correctly reflect `present`/`absent`/`half_day` based on check-in/out presence for a handful of manually-seeded test scenarios.

---

## Phase 4: Time-Off Requests & Admin Approval Workflow

### Scope
- Resolve the `Leave` schema gap from `Architecture.md §3.3` (Option A or B for the type enum) and add `adminComments`, `reviewedBy`, `reviewedAt`, and the `endDate >= startDate` validator.
- Implement `leaveController.createLeaveRequest`, `getLeaveRequests` (self/org variants), and add `reviewLeaveRequest` (approve/reject) with the required-comment-on-reject rule.
- Implement the leave→attendance status sync per the approach chosen in Phase 3 (derived lookup at read-time, or a write into `Attendance` at approval time — if the latter, wrap the approval + attendance write in a MongoDB session/transaction if the deployment target is a replica set; otherwise implement compensating error handling per `Rules.md §1.3`/`§2` guidance).
- Resolve the `/api/leave` vs `/api/leaves` path naming inconsistency flagged in `Architecture.md §4`, and make `server.js`'s mount path and `leaveService.js`'s request paths match exactly.
- Wire `leaveRoutes.js` to the real controller with correct middleware composition.
- Frontend: implement `leaveService.js`; build `Leave.jsx` (Employee: application form + own request list/status) and `LeaveRequests.jsx` (Admin: full request table, filter by status, approve/reject action with a comment field).

### Deliverables
- Full leave request lifecycle from submission through Admin decision.
- Approved leave visibly reflected in the employee's attendance data.

### Acceptance Criteria / API Testing Steps
- [ ] `POST /api/leave` as Employee with a valid type/date-range/reason creates a `status: "pending"` document.
- [ ] `POST /api/leave` with `endDate` before `startDate` returns `422`/`400` and no document is created.
- [ ] `GET /api/leave/my` as Employee returns only their own requests, of any status.
- [ ] `GET /api/leave/all` as Employee returns `403`; as Admin returns all requests, filterable by `status`.
- [ ] `PUT /api/leave/:id/reject` as Admin without an `adminComments` value in the body returns `400` (comment is required on rejection).
- [ ] `PUT /api/leave/:id/approve` as Admin succeeds, and a subsequent `GET /api/attendance/my` (as that employee) or `GET /api/attendance/all` (as Admin) for a date inside the approved range shows `leave` status.
- [ ] An Employee token cannot call `PUT /api/leave/:id/approve` or `/reject` on any request, including their own (`403`).
- [ ] Employee attempting to act on another employee's leave request ID (e.g., trying to cancel it) is rejected regardless of the request's status.
- [ ] Frontend: Admin's `LeaveRequests.jsx` approve/reject action requires entering a comment before the reject button is enabled/submits.

---

## Phase 5: Payroll Visibility, Admin Controls, and UI Layouts

### Scope
- Implement `payrollController.getPayrollData` (self/org variants), add `getPayrollByUserId` and `updatePayroll` (Admin-only), with `netPay` always recomputed server-side from `basicSalary + allowances - deductions`.
- Add the `{ user: 1, month: 1 }` unique index on `Payroll`.
- Wire `payrollRoutes.js` to the real controller with correct middleware composition.
- Frontend: implement `payrollService.js`; build `Payroll.jsx` (Employee: read-only breakdown, most recent `month`) and `AdminPayroll.jsx` (org-wide table + per-employee edit form).
- Finish `EmployeeDashboard.jsx` and `AdminDashboard.jsx` to aggregate real data from all prior phases (profile summary, attendance summary, leave summary / org stat strip + pending approvals preview, per `PRD.md §5.2`).
- Fully build out `AdminLayout.jsx`/`EmployeeLayout.jsx` navigation shells and apply the visual design system from `Design.md` (install and configure Tailwind, or finalize the plain-CSS alternative, per `Architecture.md §5.6`).
- Full regression pass on the isolation rules from `Rules.md §2` now that every domain (profile, attendance, leave, payroll) is live — confirm nothing added in Phase 5's dashboard aggregation queries accidentally leaks cross-employee data (e.g., an Admin stat strip computing "average salary" must not expose it through a route reachable by Employee tokens).

### Deliverables
- Complete payroll read/write surface respecting the Employee-read-only / Admin-full-control split.
- Fully assembled, data-driven Employee and Admin dashboards.
- Styled, responsive UI matching `Design.md` across both layouts.

### Acceptance Criteria / API Testing Steps
- [ ] `GET /api/payroll/my` as Employee returns their most recent `month`'s breakdown; no edit-capable endpoint is reachable by their token (confirm `PUT /api/payroll/:userId` with their own token still returns `403`, since only Admin should hold this route).
- [ ] `PUT /api/payroll/:userId` as Admin with `{ basicSalary, allowances, deductions }` returns an updated document where `netPay` equals the server-computed value, even if a different `netPay` was included in the request body.
- [ ] `GET /api/payroll/all` as Employee returns `403`; as Admin returns paginated org-wide data.
- [ ] Attempting to create a second `Payroll` document for the same `user` + `month` returns `409` (unique index enforced).
- [ ] `EmployeeDashboard.jsx` renders real profile, attendance, and leave summary data for the logged-in user (no more placeholder `<div>Employee Dashboard</div>`).
- [ ] `AdminDashboard.jsx` renders real org stats, a pending-approvals preview, and links into each management page (no more placeholder `<div>Admin Dashboard</div>`).
- [ ] All status badges (attendance statuses, leave statuses) render with the color mapping defined in `Design.md`, consistently across Employee and Admin views.
- [ ] Full regression: log in as two distinct Employee accounts in two browser sessions and confirm neither can see the other's attendance, leave, or payroll data via UI or direct API call with their own valid token.
- [ ] Application is usable at desktop and mobile-width breakpoints across both `EmployeeLayout` and `AdminLayout`.
