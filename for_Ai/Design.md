# Dayflow HRMS — Design.md (UI/UX & Frontend Architecture)

> Grounded in the actual `client/src` structure: `layouts/`, `pages/employee/*`, `pages/admin/*`, `services/*`, `context/AuthContext.jsx`, `routes/AppRoutes.jsx`. Tailwind CSS is referenced by the project's README/architecture.md as the intended styling approach but is **not yet installed** in `client/package.json` — Phase 5 (`Phases.md`) must add it, or this design system must be re-implemented with plain CSS/CSS Modules against `index.css`. The tokens below are written as CSS custom properties so they work either way (as Tailwind `theme.extend` values or as plain `:root` variables in `index.css`).

## 1. Design Philosophy

Dayflow's UI supports two very different daily habits: an Employee doing a 5-second check-in and glance at their leave status, and an Admin working through a leave-approvals queue and scanning attendance across the org. The design system leans on **status color-coding** and **data-dense but readable tables** as the core visual language, kept consistent across both `EmployeeLayout` and `AdminLayout` so the product reads as one system, not two skins.

## 2. Color Tokens

```css
:root {
  /* Neutrals */
  --color-bg: #F7F8FA;
  --color-surface: #FFFFFF;
  --color-border: #E2E5EA;
  --color-text-primary: #1B1F27;
  --color-text-secondary: #5C6370;

  /* Primary (brand / actions) */
  --color-primary: #2F6FED;
  --color-primary-hover: #2559C7;
  --color-primary-contrast: #FFFFFF;

  /* Status: Leave requests (Leave.status) */
  --color-status-approved-bg: #E6F6EC;
  --color-status-approved-text: #1E9E5A;
  --color-status-rejected-bg: #FBEAEA;
  --color-status-rejected-text: #D64545;
  --color-status-pending-bg: #FDF3DC;
  --color-status-pending-text: #B9790A;

  /* Status: Attendance */
  --color-status-present-bg: #E6F6EC;
  --color-status-present-text: #1E9E5A;
  --color-status-absent-bg: #FBEAEA;
  --color-status-absent-text: #D64545;
  --color-status-halfday-bg: #FDF3DC;
  --color-status-halfday-text: #B9790A;
  --color-status-onleave-bg: #EFECFB;
  --color-status-onleave-text: #6B5CE0;
}
```

If Tailwind is added per `Phases.md` Phase 5, mirror these exactly under `theme.extend.colors` in `tailwind.config.js` (e.g., `primary: { DEFAULT: '#2F6FED', hover: '#2559C7' }`, `status: { approved: {...}, ... }`) so class names like `bg-status-approved-bg text-status-approved-text` are available directly in JSX — this avoids ad-hoc inline `style={{}}` usage scattered across `pages/`.

## 3. Typography

| Role | Font stack | Weight | Size |
|---|---|---|---|
| Page Title | System sans-serif (matches current `index.css`: `system-ui, -apple-system, "Segoe UI", Roboto, ...`) | 600 | 24px |
| Section Heading | same stack | 600 | 18px |
| Card Title | same stack | 600 | 15px |
| Body Text | same stack | 400 | 14px |
| Table Text | same stack | 400 | 13px |
| Meta/Label Text | same stack | 500 | 12px, uppercase, letter-spacing 0.02em |

The existing `client/src/index.css` already defines the base font stack on `body` — extend it rather than introducing a second font family, to avoid an inconsistent FOUC/mismatch if a webfont is added later without updating `index.css`.

## 4. Spacing

An 8px base unit, exposed as tokens so layout code (Tailwind classes or CSS variables) stays consistent between `AdminLayout` and `EmployeeLayout`:

```css
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 16px;
  --space-4: 24px;
  --space-5: 32px;
  --space-6: 48px;
}
```

- Card internal padding: `--space-4` (24px).
- Gap between dashboard cards: `--space-4`.
- Table cell padding: `--space-2` vertical, `--space-3` horizontal.
- Sidebar item padding: `--space-2` vertical, `--space-3` horizontal.

## 5. Component Architecture

### 5.1 Layouts (`client/src/layouts/`)

Both `AdminLayout.jsx` and `EmployeeLayout.jsx` are currently a bare `<div>{children}</div>` passthrough. Each should become a shared shell:

```
AdminLayout.jsx / EmployeeLayout.jsx
├── TopBar
│   ├── Dayflow logo/wordmark
│   ├── Role indicator ("Admin" / "Employee")
│   └── UserMenu (name from AuthContext, Logout action calling AuthContext.logout())
├── Sidebar
│   └── NavItem[] — role-specific link set (see §7 routing)
└── <main>{children}</main>  — page content injected via AppRoutes.jsx route elements
```

Both layouts should be built from the **same underlying shell component** (e.g., an internal `AppShell` taking a `navItems` prop) rather than fully duplicated markup, so visual changes (spacing, top bar behavior) don't have to be made twice. `AdminLayout` and `EmployeeLayout` then just supply their respective `navItems` array and wrap their route group in `AppRoutes.jsx`.

### 5.2 Services → UI mapping

Each `services/*.js` file maps to the pages that consume it:

| Service | Consuming pages |
|---|---|
| `authService.js` | `Login.jsx`, `Register.jsx` (via `AuthContext`) |
| `userService.js` | `Profile.jsx` (self), `Employees.jsx` (Admin list/edit) |
| `attendanceService.js` | `Attendance.jsx` (self), `AdminAttendance.jsx` (org-wide) |
| `leaveService.js` | `Leave.jsx` (self), `LeaveRequests.jsx` (Admin review) |
| `payrollService.js` | `Payroll.jsx` (self, read-only), `AdminPayroll.jsx` (org-wide + edit) |

Pages should call their service module directly (or via a small custom hook wrapping it, e.g., `useAttendance()`), never reach into another domain's service — e.g., `Leave.jsx` should not import `attendanceService.js` even though leave approval affects attendance; that composition happens server-side.

### 5.3 Component Hierarchy (target, to be built out from current placeholder pages)

```
App
├── AuthContext (Provider wraps AppRoutes)
└── AppRoutes
    ├── Public
    │   ├── Login.jsx
    │   │   └── LoginForm
    │   └── Register.jsx
    │       └── RegisterForm
    │
    ├── EmployeeLayout (guarded: RequireAuth)
    │   ├── EmployeeDashboard.jsx
    │   │   ├── ProfileCard
    │   │   ├── AttendanceCard
    │   │   │   └── CheckInOutButton
    │   │   └── LeaveCard
    │   │       └── StatusBadge[]
    │   ├── Profile.jsx
    │   │   └── ProfileEditForm (phone, address, profilePictureUrl only)
    │   ├── Attendance.jsx
    │   │   ├── ViewToggle (Daily / Weekly)
    │   │   └── DataTable (self-scoped attendance rows)
    │   ├── Leave.jsx
    │   │   ├── LeaveApplicationForm
    │   │   └── DataTable (own leave requests)
    │   │       └── StatusBadge
    │   └── Payroll.jsx
    │       └── PayrollBreakdownCard (read-only)
    │
    └── AdminLayout (guarded: RequireAuth + RequireRole admin)
        ├── AdminDashboard.jsx
        │   ├── OrgStatStrip
        │   ├── PendingApprovalsQueue
        │   │   └── ApprovalModal
        │   │       ├── CommentField (maps to adminComments)
        │   │       └── ApproveRejectButtons
        │   ├── MasterAttendanceGrid (DataTable)
        │   └── EmployeeListPreview (DataTable, top N)
        ├── Employees.jsx
        │   ├── DataTable (search, filter, paginate)
        │   ├── EmployeeCreateForm
        │   └── EmployeeEditForm (full field access incl. role/isActive)
        ├── AdminAttendance.jsx
        │   └── DataTable (org-wide, filterable by employee/date)
        ├── LeaveRequests.jsx
        │   ├── DataTable (filterable by status)
        │   └── ApprovalModal (shared with AdminDashboard)
        └── AdminPayroll.jsx
            ├── DataTable (org-wide, filterable by month)
            └── PayrollEditForm (basicSalary, allowances, deductions — netPay computed/displayed, not directly editable)

Shared components (new folder to add: client/src/components/)
├── common/
│   ├── Button.jsx        (Primary / Secondary / Danger variants)
│   ├── Card.jsx           (base card shell)
│   └── StatusBadge.jsx    (single source of truth for all status color mapping, §2)
├── forms/
│   ├── FormField.jsx      (label + input + validation message)
│   └── (LeaveApplicationForm.jsx, ProfileEditForm.jsx, EmployeeEditForm.jsx, PayrollEditForm.jsx)
├── tables/
│   └── DataTable.jsx      (generic: columns, rows, pagination, optional row actions — reused across Attendance/Employees/LeaveRequests/Payroll)
└── modals/
    ├── Modal.jsx           (base modal shell)
    └── ApprovalModal.jsx   (the only place a leave request can be approved/rejected)
```

There is currently no `client/src/components/` directory in the repository — every page is a flat, self-contained placeholder. This directory should be introduced as part of Phase 2 onward as real forms/tables are built, rather than duplicating form/table markup inside each page file.

### 5.4 Key component notes

- **`StatusBadge`** is the only component allowed to render a status pill (attendance's four states or leave's three states). It takes a `status` string and looks up label/color from one shared mapping table sourced from the tokens in §2 — this guarantees an Admin scanning `AdminAttendance.jsx` and an Employee checking `Attendance.jsx` read identical colors for identical states.
- **`DataTable`** is generic (columns config, rows, pagination props, optional row-action slot) and backs `Employees.jsx`, `AdminAttendance.jsx`, `LeaveRequests.jsx`, `AdminPayroll.jsx`, and the self-scoped tables in `Attendance.jsx`/`Leave.jsx` — one implementation, not five bespoke tables.
- **`ApprovalModal`** is the single place a leave request transitions from `pending`, whether triggered from `AdminDashboard.jsx`'s queue preview or the full `LeaveRequests.jsx` table. This keeps the "comment required on reject" rule (`PRD.md §5.5`, `Phases.md` Phase 4) enforced in exactly one place in the UI, matching the single `reviewLeaveRequest` controller path on the backend.
- **`ProfileEditForm`** vs **`EmployeeEditForm`** must remain separate components, not one component with a "mode" prop — this mirrors the backend's separate allow-lists (`Rules.md §2.2`) and prevents an Admin-only field from ever being reachable through the self-edit code path, even accidentally, during a future refactor.
- **`CheckInOutButton`** should derive its own state (show "Check In" vs "Check Out" vs disabled "Done for today") from the current day's `attendanceService.getAttendanceRecords()` result rather than local component state alone, so a page refresh mid-day reflects the true server state.

## 6. Wireframe Layout Specs

### 6.1 Employee Views (`EmployeeLayout` + `pages/employee/*`)

**`EmployeeDashboard.jsx`**
```
┌───────────────────────────────────────────────────────────┐
│  TopBar: Dayflow | "Employee"  ...  [Name ▾ Logout]         │
├───────────┬───────────────────────────────────────────────┤
│ Sidebar    │  Welcome back, {user.name}                     │
│ - Dashboard│  ┌───────────────┐ ┌───────────────┐            │
│ - Profile  │  │ ProfileCard   │ │ AttendanceCard │            │
│ - Attendance│ │ name, dept,   │ │ [Check In/Out] │            │
│ - Leave    │  │ [Edit link]   │ │ week strip      │            │
│ - Payroll  │  └───────────────┘ └───────────────┘            │
│           │  ┌───────────────────────────────────┐          │
│           │  │ LeaveCard: recent request status,   │          │
│           │  │ [+ Apply for Leave]                 │          │
│           │  └───────────────────────────────────┘          │
└───────────┴───────────────────────────────────────────────┘
```

**`Attendance.jsx`** — `ViewToggle` (Daily/Weekly) above a `DataTable` of the employee's own `checkIn`/`checkOut`/derived-status rows, most recent first.

**`Leave.jsx`** — `LeaveApplicationForm` (type, start date, end date, reason) above a `DataTable` of the employee's own requests with `StatusBadge` per row; a `pending` row shows a "Cancel" action, other statuses do not.

**`Payroll.jsx`** — single `PayrollBreakdownCard`: `month`, `basicSalary`, `allowances`, `deductions`, `netPay`, no edit controls rendered at all (not just disabled — absent).

### 6.2 Admin Views (`AdminLayout` + `pages/admin/*`)

**`AdminDashboard.jsx`**
```
┌───────────────────────────────────────────────────────────┐
│  TopBar: Dayflow | "Admin"  ...  [Name ▾ Logout]             │
├───────────┬───────────────────────────────────────────────┤
│ Sidebar    │  OrgStatStrip: headcount | present today |      │
│ - Dashboard│  on leave today | pending approvals             │
│ - Employees│  ┌───────────────────────────────────────────┐  │
│ - Attendance│ │ PendingApprovalsQueue (top N)                │  │
│ - Leaves   │  │ name | type | dates | [Approve] [Reject]     │  │
│ - Payroll  │  └───────────────────────────────────────────┘  │
│           │  ┌───────────────────────────────────────────┐  │
│           │  │ MasterAttendanceGrid (today/this week)       │  │
│           │  └───────────────────────────────────────────┘  │
│           │  ┌───────────────────────────────────────────┐  │
│           │  │ EmployeeListPreview (DataTable, top N)       │  │
│           │  └───────────────────────────────────────────┘  │
└───────────┴───────────────────────────────────────────────┘
```

**`Employees.jsx`** — full `DataTable` (search by name/email, filter by role/department, paginated) with row click opening `EmployeeEditForm` (full field access including `role`, `isActive`) and a top-of-page "Add Employee" action opening `EmployeeCreateForm`.

**`AdminAttendance.jsx`** — full org-wide `DataTable`, filters for employee and date range, `StatusBadge` per row, matching the color mapping used in the Employee-facing `Attendance.jsx`.

**`LeaveRequests.jsx`** — full `DataTable` filterable by `status`, each row's Approve/Reject actions opening the shared `ApprovalModal` with a required comment field on reject.

**`AdminPayroll.jsx`** — full org-wide `DataTable` filterable by `month`, row click opens `PayrollEditForm` (`basicSalary`, `allowances`, `deductions` editable; `netPay` shown as a computed, read-only value that updates live in the form preview but is authoritatively recalculated server-side on save).

## 7. Routing ↔ Layout Mapping

Reflects the current `AppRoutes.jsx` route list, to be wrapped in the layouts/guards described above (no route paths change, only what wraps them):

```
/                      → Login            (public)
/login                 → Login            (public)
/register              → Register         (public)

/employee/dashboard    → EmployeeLayout → EmployeeDashboard   (RequireAuth)
/employee/profile      → EmployeeLayout → Profile              (RequireAuth)
/employee/attendance   → EmployeeLayout → Attendance            (RequireAuth)
/employee/leave        → EmployeeLayout → Leave                 (RequireAuth)
/employee/payroll      → EmployeeLayout → Payroll                (RequireAuth)

/admin/dashboard        → AdminLayout → AdminDashboard          (RequireAuth + RequireRole admin)
/admin/employees        → AdminLayout → Employees                (RequireAuth + RequireRole admin)
/admin/attendance       → AdminLayout → AdminAttendance          (RequireAuth + RequireRole admin)
/admin/leaves           → AdminLayout → LeaveRequests            (RequireAuth + RequireRole admin)
/admin/payroll          → AdminLayout → AdminPayroll             (RequireAuth + RequireRole admin)
```
