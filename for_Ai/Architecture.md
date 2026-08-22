# Dayflow HRMS — Architecture Document

> Reflects the actual `dayflow_odoo-main` repository at time of writing. Current state is a **structural scaffold**: every listed file exists, but controller/route/service bodies are placeholder stubs returning static "will implement later" messages. This document describes both the architecture as it stands and the concrete schema/endpoint contracts it must be filled in to match.

## 1. High-Level Architecture (MERN)

```
┌────────────────────┐        Axios (Bearer JWT)        ┌─────────────────────┐
│   React Client      │ ────────────────────────────────► │   Express Server     │
│   (Vite, port 5173) │                                    │   (port 5000)         │
│                      │ ◄──────────────────────────────── │                      │
│  AppRoutes.jsx       │            JSON responses          │  routes/*.js         │
│  AuthContext.jsx     │                                    │      │                │
│  layouts/*Layout.jsx │                                    │      ▼                │
│  pages/employee/*    │                                    │  authMiddleware.js    │
│  pages/admin/*       │                                    │  (protect, authorize) │
│  services/*.js       │                                    │      │                │
└────────────────────┘                                    │      ▼                │
                                                             │  controllers/*.js     │
                                                             │      │                │
                                                             │      ▼                │
                                                             │  models/*.js (Mongoose)│
                                                             └──────────┬───────────┘
                                                                        │ Mongoose ODM
                                                                        ▼
                                                             ┌─────────────────────┐
                                                             │     MongoDB           │
                                                             │  (config/db.js)       │
                                                             └─────────────────────┘
```

**Request flow:** `Client (service file) → Axios instance (api.js) → Express route (routes/*.js) → authMiddleware (protect/authorize) → Controller (controllers/*.js) → Mongoose model (models/*.js) → MongoDB`, with `errorMiddleware.js` catching thrown/forwarded errors at the end of the pipeline.

### 1.1 Tech Stack (as declared in package.json files)

| Layer | Technology | Source |
|---|---|---|
| Frontend framework | React 18.3 | `client/package.json` |
| Build tool / dev server | Vite 5.4 (`@vitejs/plugin-react`) | `client/package.json`, `vite.config.js` |
| Routing | react-router-dom 6.28 | `client/package.json`, `AppRoutes.jsx` |
| HTTP client | axios 1.7 | `client/package.json`, `services/api.js` |
| Global auth state | React Context API | `context/AuthContext.jsx` |
| Styling | Tailwind CSS (documented, **not yet installed** — see PRD §6.6) | `README.md` / `architecture.md` |
| Backend runtime | Node.js + Express 4.19 | `server/package.json`, `server.js` |
| Database | MongoDB via Mongoose 8.7 | `server/package.json`, `config/db.js` |
| Auth | jsonwebtoken 9.0 + bcryptjs 2.4 | `server/package.json` |
| Dev tooling | nodemon (server), concurrently (root) | `server/package.json`, root `package.json` |
| HTTP logging | morgan 1.10 (installed, not yet wired into `server.js`) | `server/package.json` |

## 2. Exact File Tree (as extracted from the repository)

```
dayflow_odoo-main/
├── .gitignore
├── README.md
├── architecture.md                     # pre-existing planning doc; this Architecture.md supersedes it with implementation detail
├── package.json                        # root: concurrently scripts (dev/start/install-all)
│
├── client/
│   ├── .env.example                    # VITE_API_URL=http://localhost:5000/api
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js                  # react() plugin, dev server port 5173
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.jsx                     # renders <AppRoutes />
│       ├── main.jsx                    # createRoot entry — needs react-dom/client fix, see PRD §6.6
│       ├── index.css                   # base/global styles
│       ├── context/
│       │   └── AuthContext.jsx         # createContext, useAuth hook, AuthProvider (currently empty value {})
│       ├── layouts/
│       │   ├── AdminLayout.jsx         # currently a bare <div>{children}</div> passthrough
│       │   └── EmployeeLayout.jsx      # currently a bare <div>{children}</div> passthrough
│       ├── routes/
│       │   └── AppRoutes.jsx           # BrowserRouter + Routes; no auth/role guards yet
│       ├── services/
│       │   ├── api.js                  # axios instance, baseURL from VITE_API_URL
│       │   ├── authService.js          # login(), register() — stubs returning {}
│       │   ├── userService.js          # getCurrentUser(), getUsers() — stubs
│       │   ├── attendanceService.js    # logAttendance(), getAttendanceRecords() — stubs
│       │   ├── leaveService.js         # createLeaveRequest(), getLeaveRequests() — stubs
│       │   └── payrollService.js       # getPayrollData() — stub
│       └── pages/
│           ├── Login.jsx               # <div>Login</div> placeholder
│           ├── Register.jsx            # <div>Register</div> placeholder
│           ├── employee/
│           │   ├── EmployeeDashboard.jsx
│           │   ├── Profile.jsx
│           │   ├── Attendance.jsx
│           │   ├── Leave.jsx
│           │   └── Payroll.jsx         # all five are placeholder <div>{Name}</div> components
│           └── admin/
│               ├── AdminDashboard.jsx
│               ├── Employees.jsx
│               ├── AdminAttendance.jsx
│               ├── LeaveRequests.jsx
│               └── AdminPayroll.jsx    # all five are placeholder <div>{Name}</div> components
│
└── server/
    ├── .env.example                    # PORT, MONGO_URI, JWT_SECRET
    ├── package.json
    ├── package-lock.json
    ├── server.js                       # express app bootstrap + route mounting (see §5 casing bug)
    ├── server_output.txt               # stray dev-run crash log (EADDRINUSE); should not be committed
    ├── config/
    │   └── db.js                       # mongoose.connect() via MONGO_URI (note: uses ESM `import`, rest of server uses CommonJS `require` — see §5)
    ├── controllers/
    │   ├── authController.js           # register(), login() — stubs
    │   ├── UserController.js           # getProfile(), updateProfile() — stubs
    │   ├── attendanceController.js     # logAttendance(), getAttendanceRecords() — stubs
    │   ├── leaveController.js          # createLeaveRequest(), getLeaveRequests() — stubs
    │   └── payrollController.js        # getPayrollData() — stub
    ├── middleware/
    │   ├── authMiddleware.js           # protect(), authorize(...roles) — both currently no-op next()
    │   └── errorMiddleware.js          # errorHandler() — implemented, generic 500/status passthrough
    ├── models/
    │   ├── User.js                     # implemented schema, see §3.1
    │   ├── Attendance.js               # implemented schema, see §3.2
    │   ├── Leave.js                    # implemented schema, see §3.3
    │   └── Payroll.js                  # implemented schema, see §3.4
    ├── routes/
    │   ├── authRoutes.js               # POST /register, POST /login — inline stub handlers, not wired to authController
    │   ├── UserRoutes.js               # GET/PUT /profile — inline stub handlers, not wired to UserController
    │   ├── attendanceRoutes.js         # POST /log, GET /records — inline stub handlers
    │   ├── leaveRoutes.js              # POST /request, GET /requests — inline stub handlers
    │   └── payrollRoutes.js            # GET /data — inline stub handler
    └── utils/
        └── generateToken.js            # generateToken(id) — stub returning ""
```

**Notable current-state gap:** the route files (`routes/*.js`) do not call into the corresponding controller files (`controllers/*.js`) at all — each route file defines its own inline placeholder handler. Wiring routes to controllers is part of Phase 1/2 work, not already done.

## 3. Database Schemas (Mongoose)

### 3.1 `User` (`server/models/User.js`) — as implemented

```javascript
{
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role:     { type: String, enum: ["user", "admin"], default: "user" },
  isActive: { type: Boolean, default: true },
  // timestamps: true → createdAt, updatedAt
}
// instance method: matchPassword(enteredPassword) → bcrypt.compare(...)
```

**Proposed extension** (required to satisfy PRD §5.3 profile fields and §5.1 email verification, not yet present):

```javascript
{
  employeeId:        { type: String, unique: true, sparse: true }, // human-readable ID, distinct from Mongo _id
  isVerified:         { type: Boolean, default: false },
  verificationToken:  { type: String },
  phone:               { type: String },
  address:             { type: String },
  profilePictureUrl:   { type: String },
  designation:         { type: String },  // Admin-editable only
  department:          { type: String },  // Admin-editable only
}
```

A pre-save hook must be added to hash `password` with bcryptjs when it is new/modified — the current model only defines the comparison method, not the hashing hook.

### 3.2 `Attendance` (`server/models/Attendance.js`) — as implemented

```javascript
{
  user:     { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date:     { type: Date, required: true },
  checkIn:  { type: Date, required: true },
  checkOut: { type: Date },
  // timestamps: true
}
```

**Gap vs. PRD §5.4:** there is no `status` field, so `Present`/`Absent`/`Half-day`/`Leave` cannot currently be stored directly. Two viable approaches:

- **(a) Derived at read-time:** compute status per record/day from `checkIn`/`checkOut` presence plus a lookup against `Leave` documents with `status: "approved"` covering that date. No schema change required, but every read path must apply the same derivation logic (centralize it in `attendanceController.js`, not duplicated per route).
- **(b) Stored field (recommended for query performance on Master Attendance views):**

```javascript
status: { type: String, enum: ["present", "absent", "half_day", "leave"], default: "absent" }
```
with the value set at check-in/out time and overwritten by the leave-approval handler when a request is approved.

Recommended indexes (either approach):
```javascript
attendanceSchema.index({ user: 1, date: 1 }, { unique: true }); // one record per user per day; also prevents duplicate check-in
attendanceSchema.index({ date: 1 });
```

### 3.3 `Leave` (`server/models/Leave.js`) — as implemented

```javascript
{
  user:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type:      { type: String, enum: ["sick", "vacation", "personal", "other"], required: true },
  startDate: { type: Date, required: true },
  endDate:   { type: Date, required: true },
  status:    { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  reason:    { type: String },
  // timestamps: true
}
```

**Gap vs. PRD §5.5:** the original product spec calls for leave types `Paid`/`Sick`/`Unpaid` and an `adminComments` field, neither of which matches the current enum (`sick`/`vacation`/`personal`/`other`) or fields. This is a product decision to resolve before Phase 4, with two options:

- **Option A (minimal change):** keep the existing enum values as-is and treat `vacation`+`personal`+`other` as sub-types of what the PRD calls "Paid", `sick` as "Sick", and add a separate `isPaid: Boolean` flag to represent "Unpaid" leave orthogonally to `type`.
- **Option B (schema migration):** change the enum to `["paid", "sick", "unpaid"]` to match the PRD exactly. This is a breaking change for any existing seeded/test data and must ship with a migration script.

Either way, add:
```javascript
adminComments: { type: String },
reviewedBy:    { type: mongoose.Schema.Types.ObjectId, ref: "User" },
reviewedAt:    { type: Date },
```
and a validation rule: `endDate >= startDate` (Mongoose custom validator or pre-save check, since Mongoose doesn't support cross-field `min`/`max` natively).

Recommended indexes:
```javascript
leaveSchema.index({ user: 1 });
leaveSchema.index({ status: 1 });
```

### 3.4 `Payroll` (`server/models/Payroll.js`) — as implemented

```javascript
{
  user:         { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  month:        { type: Date, required: true },
  basicSalary:  { type: Number, required: true },
  allowances:   { type: Number, default: 0 },
  deductions:   { type: Number, default: 0 },
  netPay:       { type: Number, required: true },
  // timestamps: true
}
```

**Note on naming:** the originating product spec uses `netSalary`/`payPeriod`; the actual model uses `netPay`/`month`. This document treats the **actual model field names as authoritative** — `Architecture.md`, `Rules.md`, and API examples below all use `netPay`/`month`. If product/design language must say "pay period" or "net salary" in the UI, that is a display-label choice in `Design.md`, not a schema rename.

`netPay` must be computed server-side (`basicSalary + allowances - deductions`) on every create/update in `payrollController.js` — never trust a client-submitted `netPay` value, even though the schema technically allows one to be posted.

Recommended index:
```javascript
payrollSchema.index({ user: 1, month: 1 }, { unique: true }); // one payroll doc per user per pay period
```

### 3.5 Entity Relationship Summary

```
User (1) ──── (M) Attendance   [Attendance.user → User._id]
User (1) ──── (M) Leave        [Leave.user → User._id]
User (1) ──── (M) Payroll      [Payroll.user → User._id, one per month]
```

All three dependent collections reference `User` by `ObjectId`; there is no separate `Employee` collection — profile/job data lives directly on `User` (see proposed extension in §3.1).

## 4. API Endpoint Matrix

Base path: `/api` (mounted in `server.js`: `/api/auth`, `/api/users`, `/api/attendance`, `/api/leave`, `/api/payroll`).

> **Note:** `server.js` mounts leave routes at `/api/leave` (singular), while `architecture.md`'s planned contract and this document's URL examples elsewhere use `/api/leaves` (plural). Pick one and make `server.js`'s `app.use(...)` path and the frontend `leaveService.js` base path match exactly — this is called out explicitly in `Rules.md` as a Phase 1/4 checklist item.

| Method | Path | Controller Function | Middleware | Request Body | Response |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | `authController.register` | none (public) | `{ name, email, password }` | `201 { userId, message }` |
| POST | `/api/auth/login` | `authController.login` | none (public) | `{ email, password }` | `200 { token, user: { id, name, email, role } }` |
| GET | `/api/users/profile` | `UserController.getProfile` | `protect` | — | `200 { user profile (self) }` |
| PUT | `/api/users/profile` | `UserController.updateProfile` | `protect` | `{ phone?, address?, profilePictureUrl? }` | `200 { updated profile }` (server allow-lists fields) |
| GET | `/api/users` | `UserController.getAllUsers` *(to add)* | `protect`, `authorize("admin")` | Query: `?search=&role=&page=` | `200 { data: [...], page, total }` |
| GET | `/api/users/:id` | `UserController.getUserById` *(to add)* | `protect`, `authorize("admin")` | — | `200 { user profile }` |
| PUT | `/api/users/:id` | `UserController.updateUserById` *(to add)* | `protect`, `authorize("admin")` | `{ any editable field incl. role, isActive }` | `200 { updated profile }` |
| POST | `/api/attendance/check-in` | `attendanceController.logAttendance` (check-in half) | `protect` | — | `200 { checkIn }` / `409` if already checked in today |
| PUT | `/api/attendance/check-out` | `attendanceController.logAttendance` (check-out half) *(controller currently only exposes one combined `logAttendance` — split or branch on presence of existing record)* | `protect` | — | `200 { checkOut }` |
| GET | `/api/attendance/my` | `attendanceController.getAttendanceRecords` (self-scoped) | `protect` | Query: `?view=daily\|weekly&date=` | `200 { records: [...] }` |
| GET | `/api/attendance/all` | `attendanceController.getAttendanceRecords` (org-scoped) | `protect`, `authorize("admin")` | Query: `?userId=&date=&page=` | `200 { data: [...], page, total }` |
| POST | `/api/leave` | `leaveController.createLeaveRequest` | `protect` | `{ type, startDate, endDate, reason }` | `201 { leaveRequest }` |
| GET | `/api/leave/my` | `leaveController.getLeaveRequests` (self-scoped) | `protect` | Query: `?status=` | `200 { data: [...] }` |
| GET | `/api/leave/all` | `leaveController.getLeaveRequests` (org-scoped) | `protect`, `authorize("admin")` | Query: `?status=&userId=&page=` | `200 { data: [...], page, total }` |
| PUT | `/api/leave/:id/approve` | `leaveController.reviewLeaveRequest` *(to add)* | `protect`, `authorize("admin")` | `{ adminComments? }` | `200 { leaveRequest }` |
| PUT | `/api/leave/:id/reject` | `leaveController.reviewLeaveRequest` *(to add)* | `protect`, `authorize("admin")` | `{ adminComments }` (required) | `200 { leaveRequest }` |
| GET | `/api/payroll/my` | `payrollController.getPayrollData` (self-scoped) | `protect` | — | `200 { basicSalary, allowances, deductions, netPay, month }` |
| GET | `/api/payroll/all` | `payrollController.getPayrollData` (org-scoped) *(to branch by role)* | `protect`, `authorize("admin")` | Query: `?month=&page=` | `200 { data: [...], page, total }` |
| GET | `/api/payroll/:userId` | `payrollController.getPayrollByUserId` *(to add)* | `protect`, `authorize("admin")` | — | `200 { payroll detail }` |
| PUT | `/api/payroll/:userId` | `payrollController.updatePayroll` *(to add)* | `protect`, `authorize("admin")` | `{ basicSalary?, allowances?, deductions?, month }` | `200 { updated payroll, netPay recalculated server-side }` |

### 4.1 Standard Error Response (via `errorMiddleware.js`)

```json
{
  "message": "Not authorized, no token",
  "stack": null
}
```
`stack` is included only when `NODE_ENV !== "production"`, per the existing `errorHandler` implementation — this behavior should be kept as-is.

Status codes to standardize as controllers are implemented: `400` validation, `401` unauthenticated (`protect` failures), `403` unauthorized/role mismatch (`authorize` failures), `404` not found, `409` conflict (duplicate check-in, duplicate payroll for same user+month), `422` semantic validation (e.g., `endDate < startDate`).

## 5. Known Structural Issues to Resolve (blocking, not cosmetic)

These exist in the repository today and will prevent the application from running correctly even once controller logic is filled in:

1. **Route require casing mismatch:** `server.js` does `require("./routes/userRoutes")` (lowercase `u`) but the file is `server/routes/UserRoutes.js` (capital `U`). Works on case-insensitive filesystems, breaks on case-sensitive ones (most Linux production hosts). **Fix:** rename the file to `userRoutes.js` (matching the other route files' lowercase convention) and update the `require`.
2. **`config/db.js` uses ESM `import`/`export default`** while the rest of `server/` uses CommonJS `require`/`module.exports`. Unless `server/package.json` sets `"type": "module"` (it does not), this file will throw a syntax error the first time it's required. **Fix:** convert `db.js` to CommonJS (`const mongoose = require("mongoose"); module.exports = connectDB;`) or convert the whole server to ESM consistently — pick one, don't mix.
3. **`server.js` never calls `connectDB()`** — `config/db.js` exports a connection function that is not imported or invoked anywhere in `server.js`. The app currently boots without a database connection.
4. **`client/src/main.jsx`** imports `createRoot` from `"react-dom"`; in React 18 this must come from `"react-dom/client"`. As written, the client fails to mount.
5. **`client/src/routes/AppRoutes.jsx`** imports `"./index.css"`, a file that does not exist at that relative path (`index.css` lives in `client/src/`, one level up from `routes/`). **Fix:** move the import to `App.jsx` or `main.jsx`, or correct the relative path to `"../index.css"`.
6. **Tailwind CSS is documented but not installed** — no `tailwindcss`/`postcss`/`autoprefixer` in `client/package.json`, no `tailwind.config.js`. `Design.md`'s component styling either needs Tailwind actually added in Phase 1, or the design system needs to be re-specified for plain CSS/CSS Modules.
7. **Route files bypass their corresponding controllers.** Every file in `server/routes/` defines its own inline stub handler instead of importing and calling the matching function from `server/controllers/`. This must be corrected as controllers are implemented, or the controller files become dead code.
8. **`server/server_output.txt`** is a committed crash log (`EADDRINUSE`) with a local Windows filesystem path in the stack trace. Should be removed and added to `.gitignore`.
