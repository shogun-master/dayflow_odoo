# Dayflow HRMS — Product Requirements Document (PRD)

> **Codebase basis:** This PRD is written against the actual `dayflow_odoo-main` repository (MERN stack: React/Vite client, Express/MongoDB/Mongoose server, JWT + bcryptjs auth). As of this snapshot, the repository is a **structural scaffold** — routes, controllers, and pages exist as named files with placeholder logic ("will implement later"). This PRD defines the product behavior that scaffold must be built out to deliver.

## 1. Executive Summary

Dayflow is a Human Resource Management System (HRMS) that digitizes core HR operations for a single organization: employee onboarding, profile management, daily attendance tracking, leave/time-off requests, and payroll visibility. It is built as a two-role application — **Admin (HR Officer)** and **Employee** — with a React SPA client talking to an Express REST API backed by MongoDB.

The current repository establishes the intended shape of the system (folder structure, model files, route files, service files, layout components) but the business logic inside those files is not yet implemented. This document specifies what each of those placeholder pieces must actually do.

## 2. Business Objectives

1. Replace ad-hoc spreadsheet/email HR workflows with a single authenticated system of record.
2. Give Admin/HR a real-time view of who is present, who is on leave, and who needs a leave decision, without manual reconciliation.
3. Give Employees self-service access to their own attendance, leave status, and payroll breakdown — reducing "what's my leave balance" / "did HR see my request" HR-desk interruptions.
4. Guarantee, structurally, that an Employee can never see or alter another employee's personal or compensation data.

## 3. HR Operations Scope

### 3.1 In Scope
- JWT-based authentication (register, login) with bcryptjs password hashing.
- Role-based access control distinguishing `admin` and `user` (Employee) roles on the `User` model.
- Employee self-service profile view/edit (limited fields).
- Admin management of all employee profiles.
- Daily check-in / check-out attendance logging, with daily/weekly views.
- Leave/time-off request submission and Admin approval/rejection workflow.
- Read-only payroll visibility for Employees; full payroll control for Admin.
- Two distinct client experiences (`EmployeeLayout` / `AdminLayout`) served from one React app via `AppRoutes.jsx`.

### 3.2 Out of Scope (v1)
- Payroll disbursement / bank integration / statutory tax computation engines.
- Recruitment / Applicant Tracking.
- Performance reviews, goal-setting, or 1:1 tracking.
- Shift scheduling / rostering / multi-location time zones.
- Multi-tenant / multi-organization support (single MongoDB database, single org).
- Native mobile apps (responsive web only, given the Tailwind/Vite client).

## 4. Role Permission Matrix

The `User` model's `role` field stores either `"user"` (Employee-facing role in this PRD) or `"admin"`. The matrix below is the authoritative behavior the `authMiddleware.js` `protect`/`authorize` functions and every controller must enforce once implemented.

| Capability | Admin | Employee (`role: "user"`) |
|---|---|---|
| Register account | Yes (or provisioned by another Admin) | Yes (self-registration) |
| Login | Yes | Yes (only if `isActive: true`) |
| View own profile (`GET /api/users/profile`) | Yes | Yes |
| Edit own profile (`PUT /api/users/profile`) | Yes | Yes — limited fields only (phone, address, profile picture) |
| View any employee's profile | Yes (`GET /api/users`, `GET /api/users/:id`) | No |
| Edit any employee's profile (job title, department, salary-linked fields, role, active status) | Yes | No |
| Deactivate/reactivate an employee (`isActive`) | Yes | No |
| Check in / check out (`POST /api/attendance/check-in`, `PUT /api/attendance/check-out`) | Yes (own record) | Yes (own record) |
| View own attendance (`GET /api/attendance/my`) | Yes | Yes |
| View all employees' attendance (`GET /api/attendance/all`) | Yes | No |
| Submit leave request (`POST /api/leaves`) | Yes (own request) | Yes (own request) |
| View own leave requests (`GET /api/leaves/my`) | Yes | Yes |
| View all leave requests (`GET /api/leaves/all`) | Yes | No |
| Approve / reject leave (`PUT /api/leaves/:id/approve`, `/reject`) | Yes | No |
| View own payroll (`GET /api/payroll/my`) | Yes | Yes (read-only, no edit route accessible) |
| View any/all payroll (`GET /api/payroll/all`, `GET /api/payroll/:userId`) | Yes | No |
| Edit payroll structure (`PUT /api/payroll/:userId`) | Yes | No |
| Access `AdminLayout` routes (`/admin/*`) | Yes | No |
| Access `EmployeeLayout` routes (`/employee/*`) | Yes (optional, for own-data parity) | Yes |

## 5. Functional Requirements

### 5.1 Authentication (`authController.js`, `authRoutes.js`, `AuthContext.jsx`, `authService.js`)

- **Register** (`POST /api/auth/register`): accepts name, email, password, and (internally-defaulted) role. Password is hashed via bcryptjs before persisting to the `User` model (`matchPassword` instance method already defined on the schema for comparison). Public registration must always default `role` to `"user"` — it must never accept an attacker-supplied `role: "admin"` from the request body.
- **Login** (`POST /api/auth/login`): accepts email + password, verifies via `user.matchPassword()`, and on success returns a signed JWT (via `generateToken.js`, currently a stub returning `""`) plus the user's id, name, email, and role.
- **Session:** JWT is returned to the client and must be attached by `services/api.js` (Axios instance) as an `Authorization: Bearer <token>` header on subsequent requests. `AuthContext.jsx` is the single source of truth on the client for `user`, `token`, `login()`, `logout()`, and `isAuthenticated` — currently an empty context value that must be filled in.
- **Route protection:** `authMiddleware.js` exports `protect` (verify JWT, attach `req.user`) and `authorize(...roles)` (assert `req.user.role` is in the allowed set). Both currently `next()` through unconditionally and must be implemented before any other phase's endpoints can be considered secure.
- **Inactive accounts:** a `User` with `isActive: false` must be rejected at login even with correct credentials.

### 5.2 Dashboards (`EmployeeDashboard.jsx`, `AdminDashboard.jsx`)

**Employee Dashboard**
- Profile summary (name, role/title if added, quick link to `/employee/profile`).
- Attendance summary: today's check-in/out state, this week's status breakdown.
- Leave summary: most recent request(s) and their status, quick link to `/employee/leave`.

**Admin Dashboard**
- Org-wide stat strip: total active employees, present today, on leave today, pending leave requests.
- Pending Approvals preview (subset of `LeaveRequests.jsx` data) with quick approve/reject.
- Links into `Employees.jsx`, `AdminAttendance.jsx`, `LeaveRequests.jsx`, `AdminPayroll.jsx`.

### 5.3 Profile Management (`UserController.js`, `UserRoutes.js`, `Profile.jsx`, `Employees.jsx`)

- Employee can view their own profile and edit **only**: phone, address, profile picture. (These fields do not yet exist on the `User` model and must be added — see `Architecture.md §3` for the proposed schema extension.)
- Employee cannot edit name, email, role, or any compensation-linked field via `PUT /api/users/profile`; the controller must allow-list accepted fields server-side regardless of what the client submits.
- Admin can list all employees (`Employees.jsx` + `GET /api/users`), view any single profile (`GET /api/users/:id`), and edit any field on any profile (`PUT /api/users/:id`), including role and `isActive`.

### 5.4 Attendance (`attendanceController.js`, `attendanceRoutes.js`, `Attendance.jsx`, `AdminAttendance.jsx`)

- **Check-in** (`POST /api/attendance/check-in`): creates today's `Attendance` document for `req.user.id` with `checkIn` timestamp. A duplicate check-in for the same user/date must be rejected (`409`), matching the model's intent even though no unique index exists yet in the current schema (see `Architecture.md` for the proposed compound unique index).
- **Check-out** (`PUT /api/attendance/check-out`): sets `checkOut` on today's existing record. Cannot check out without a prior check-in.
- **Status derivation:** the current `Attendance` model has no `status` field. Per the product requirement (`Present`, `Absent`, `Half-day`, `Leave`), status must be **computed** (either at write-time and stored, or derived at read-time) from `checkIn`/`checkOut` presence and any overlapping `Leave` record, per the rules in `Architecture.md §3.2`.
- **Views:** Employee sees only their own records (`GET /api/attendance/my`, daily/weekly). Admin sees all employees' records (`GET /api/attendance/all`), filterable by employee and date range.

### 5.5 Leave & Time-Off (`leaveController.js`, `leaveRoutes.js`, `Leave.jsx`, `LeaveRequests.jsx`)

- **Application** (`POST /api/leaves`): Employee submits `type` (current schema enum: `sick`, `vacation`, `personal`, `other`), `startDate`, `endDate`, `reason`. New requests start `status: "pending"`.
- **Product requirement vs. current schema:** the PRD's originating spec calls for leave types `Paid`/`Sick`/`Unpaid` and an `adminComments` field on rejection/approval. The current `Leave` model does not have these. `Architecture.md §3.3` proposes the schema change (either remap the existing enum or extend it, plus add `adminComments`) needed to satisfy this requirement — this must be resolved (product decision) before Phase 4 implementation.
- **Review workflow:** Admin transitions a request to `approved` or `rejected` (`PUT /api/leaves/:id/approve`, `/reject`). A rejection should require a comment once `adminComments` is added to the schema.
- **Attendance sync:** the moment a request becomes `approved`, the corresponding date range must be reflected in that employee's attendance as `Leave` status. Given attendance status is derived (see 5.4), this can be satisfied by having the attendance read/compute logic check for an overlapping `approved` leave record — no separate write is strictly required, but if status is instead stored, the approval action must write those `Attendance` rows transactionally.
- **Isolation:** Employee sees and can only cancel their own **pending** requests (`GET /api/leaves/my`); Admin sees and acts on everyone's (`GET /api/leaves/all`).

### 5.6 Payroll (`payrollController.js`, `payrollRoutes.js`, `Payroll.jsx`, `AdminPayroll.jsx`)

- **Employee view** (`GET /api/payroll/my`): read-only breakdown of the current `Payroll` document(s) for `req.user.id` — `basicSalary`, `allowances`, `deductions`, `netPay`, `month`. No mutating route is ever exposed to the Employee role.
- **Admin view:** org-wide payroll listing (`GET /api/payroll/all`), a specific employee's payroll (`GET /api/payroll/:userId`), and the ability to create/update payroll structure (`PUT /api/payroll/:userId`), which must recompute `netPay = basicSalary + allowances - deductions` server-side rather than trusting a client-submitted `netPay`.
- Payroll is modeled per pay period (`month`), so an employee may have multiple `Payroll` documents over time; "current" payroll for a dashboard view means the most recent `month`.

## 6. Non-Functional Requirements

### 6.1 Authentication & Session
- JWTs must carry a **finite expiration** (e.g., `expiresIn: "1d"` or similar) set in `generateToken.js` — the current stub returns an empty string and must be replaced with a real `jsonwebtoken.sign()` call using `process.env.JWT_SECRET`.
- Expired or invalid tokens must be rejected by `protect` with `401`, and the client (`AuthContext.jsx` / `api.js` Axios interceptor) must clear local session state and redirect to `/login` on a `401`.

### 6.2 Password Security
- Passwords are hashed with `bcryptjs` before save (pre-save hook to be added to `User.js`, since it currently only defines the `matchPassword` comparison method but no hashing hook). Plaintext passwords must never be logged, returned in API responses, or stored.

### 6.3 Data Isolation
- Every Employee-scoped query (`/my`, `/profile` without `:id`) must filter by `req.user.id` taken from the verified JWT — never from a client-supplied `userId` in the body or query string.
- Every Admin-only route must assert `role === "admin"` via the `authorize("admin")` middleware before the controller runs, independent of any frontend route guarding in `AppRoutes.jsx`.
- MongoDB queries must never do "fetch all, filter in JS" for role-restricted data — the restriction belongs in the Mongoose query filter itself.

### 6.4 Data Integrity
- `Attendance`, `Leave`, and `Payroll` documents reference `User` via `ObjectId` (`ref: "User"`, `required: true`) — enforced by Mongoose, but application code must also verify the referenced user exists and is active before creating dependent records.
- Leave approval and any derived/synced attendance state must not be left inconsistent — see `Rules.md` for the transactional handling directive (MongoDB multi-document transactions require a replica set; if unavailable in the deployment target, the approval handler must be written defensively with compensating logic).

### 6.5 Performance
- List endpoints (`GET /api/users`, `/api/attendance/all`, `/api/leaves/all`, `/api/payroll/all`) must support pagination query params (`page`, `limit`) once implemented, rather than returning unbounded collections.
- Frequently filtered fields (`Attendance.user` + `Attendance.date`, `Leave.user` + `Leave.status`, `Payroll.user` + `Payroll.month`) should be indexed — see `Architecture.md §3` for proposed indexes.

### 6.6 Correctness of Current Scaffold (must-fix before Phase 1 is "done")
These are defects already present in the repository that block any of the above from functioning, and must be resolved as part of Phase 1, not treated as later polish:
- `server.js` requires `./routes/userRoutes`, but the file on disk is `UserRoutes.js`. This works on case-insensitive filesystems (Windows/macOS default) but **will fail to resolve on case-sensitive filesystems** (Linux, most CI/CD and production containers). Must be fixed to a single consistent casing.
- `client/src/main.jsx` imports `createRoot` from `"react-dom"` — this export lives in `"react-dom/client"` in React 18. As written, the app will not mount.
- `client/src/routes/AppRoutes.jsx` imports `"./index.css"`, but `index.css` lives at `client/src/index.css`, not `client/src/routes/index.css`. This import will fail to resolve.
- The README/`architecture.md` describe Tailwind CSS as configured, but no Tailwind dependency, config file, or PostCSS setup exists in `client/package.json` or the client directory. Tailwind must be actually installed and configured, or the design system in `Design.md` must be implemented with plain CSS instead.
