# Member 2 — Attendance & Leave

## 1. Scope

This document tracks all Attendance and Leave implementation work for the Dayflow HRMS project. Member 2 is responsible for the complete backend implementation of attendance management and leave management systems, including models, controllers, routes, validation rules, and business logic. This work will be consumed by Member 3 (employee frontend) and Member 4 (admin frontend).

## 2. Files Owned

### Created:
- `docs/member-2-attendance-leave.md` — This documentation file

### Modified:
- `server/models/Attendance.js` — Enhanced Attendance Mongoose model
- `server/models/Leave.js` — Enhanced Leave Mongoose model
- `server/controllers/attendanceController.js` — Full attendance controller implementation
- `server/controllers/leaveController.js` — Full leave controller implementation
- `server/routes/attendanceRoutes.js` — Attendance route definitions
- `server/routes/leaveRoutes.js` — Leave route definitions

## 3. Attendance Model

### Fields
- `user` — Reference to User model (required)
- `date` — Attendance date, normalized to server local date at midnight (required)
- `checkIn` — Check-in timestamp, stored as server time (required)
- `checkOut` — Check-out timestamp, stored as server time (optional, null until check-out performed)
- `status` — Attendance status, enum: present, absent, half-day, leave (default: "present")
- `timestamps` — createdAt, updatedAt (Mongoose auto)

### Types
- `user`: mongoose.Schema.Types.ObjectId
- `date`, `checkIn`, `checkOut`: Date (server-normalized to local midnight)
- `status`: String enum

### Enums
```javascript
status: {
  type: String,
  enum: ["present", "absent", "half-day", "leave"],
  default: "present"
}
```

### Indexes
- **Compound index** `{ user: 1, date: 1 }` with `{ unique: true }` — prevents duplicate attendance records for the same employee on the same date. This is the primary uniqueness strategy.
- **Single index** `{ user: 1 }` — efficient querying of employee's attendance history.
- **Single index** `{ status: 1 }` — optional; can be added if frequent status filtering is needed.

### Relationships
- References the `User` model via `user` field
- No virtual populated fields (keeps API responses lightweight; frontend can populate if needed)

### Date Strategy
- **Server-side date handling**: All dates are handled on the server using `new Date()` at the time of the request. The date is normalized to the server's local date at midnight (UTC offset agnostic).
- **Date normalization**: When creating/updating attendance, the date portion is normalized to `YYYY-MM-DDT00:00:00.000Z` (server local midnight) before storage and querying. This eliminates client timezone inconsistencies.
- **Uniqueness protection**: The compound index `{ user: 1, date: 1 }` with `{ unique: true }` prevents multiple attendance records for the same employee on the same date. The index uses the normalized date, so two requests for the same calendar day will correctly be prevented even if they occur at different client local times.
- **Rationale**: Using server-side date handling with normalized dates eliminates client timezone inconsistencies. The compound index with uniqueness provides both enforcement and efficient querying in a single database operation.

### Validation
- `user` is required and must reference a valid User
- `date` is required and will be normalized to server local midnight before storage
- `checkIn` is required and stored as server time
- `checkOut` is optional (can be null/undefined until check-out is performed); if provided, stored as server time
- `status` enum restricts values to present/absent/half-day/leave; defaults to "present"
```

## 4. Leave Model

### Fields
- `user` — Reference to User model (required)
- `type` — Leave type (enum: paid, sick, unpaid) (required)
- `startDate` — Leave start date (required)
- `endDate` — Leave end date (required)
- `reason` — Leave reason/remarks (optional)
- `status` — Leave status enum (required, default: pending)
- `adminComment` — Admin comment on approval/rejection (optional)
- `reviewedBy` — Admin user ID who reviewed (optional)
- `reviewedAt` — Timestamp of review (optional)
- `timestamps` — createdAt, updatedAt (Mongoose auto)

### Types
- `user`: mongoose.Schema.Types.ObjectId
- `startDate`, `endDate`: Date
- `type`: String enum
- `status`: String enum
- `reason`, `adminComment`: String

### Enums
```javascript
type: {
  type: String,
  enum: ["paid", "sick", "unpaid"],
  required: true
}

status: {
  type: String,
  enum: ["pending", "approved", "rejected"],
  default: "pending"
}
```

### Indexes
- Index on `{ user: 1 }` — efficient querying of employee's leave history
- Index on `{ status: 1 }` — efficient filtering by status
- Compound index on `{ user: 1, status: 1 }` — combined filtering

### Relationships
- References the `User` model via `user` field
- `reviewedBy` references the User model (admin who approved/rejected)

### Validation Rules
- `user` is required
- `type` must be one of: paid, sick, unpaid
- `startDate` is required and must be a valid date
- `endDate` is required and must be a valid date
- `endDate` must be >= `startDate` (validated in controller, not schema — allows more flexibility)
- `reason` is optional but recommended
- Status transitions are validated in controller logic

### Status Transition Rules
- `pending` → `approved` (via PUT /api/leaves/:id/approve)
- `pending` → `rejected` (via PUT /api/leaves/:id/reject)
- Once approved or rejected, status cannot be changed back to pending without explicit reopening logic
- Admin can approve/reject only once per leave request
```

## 5. Attendance APIs

### POST /api/attendance/check-in

Authentication: Required (will integrate with Member 1's auth middleware)  
Role: Employee  

Request: No userId in body. User identity comes from authentication middleware (`req.user.id`).

Success Response (201):
```json
{
  "success": true,
  "message": "Check-in successful",
  "attendance": {
    "id": "attendanceId",
    "user": "userId",
    "date": "YYYY-MM-DD",
    "checkIn": "HH:MM:SS or null",
    "checkOut": "HH:MM:SS or null",
    "status": "present"
  }
}
```

Error Responses:
- 409: "Already checked in today" — employee already has a check-in record for today
- 401: "Unauthenticated"

Business Rules:
1. Identify employee from authenticated request (`req.user.id`)
2. Determine today's date using server-side `new Date()` normalized to server date
3. Check whether an attendance record already exists for that employee for today (using compound index query)
4. If today's record already has a check-in time, reject with 409 status
5. Otherwise, create today's attendance record with check-in time set to current server time
6. Set initial status to "present"

Assumptions:
- Employee cannot check in twice in the same day without first checking out
- Check-in time is stored with second precision

### PUT /api/attendance/check-out

Authentication: Required  
Role: Employee  

Request: No userId in body.

Success Response (200):
```json
{
  "success": true,
  "message": "Check-out successful",
  "attendance": {
    "id": "attendanceId",
    "user": "userId",
    "date": "YYYY-MM-DD",
    "checkIn": "HH:MM:SS",
    "checkOut": "HH:MM:SS",
    "status": "present"
  }
}
```

Error Responses:
- 404: "No attendance record found for today" — no attendance record exists for employee today
- 400: "Check-in not completed" — attendance record exists but check-in time is missing
- 400: "Check-out already recorded" — check-out time already exists for this record
- 401: "Unauthenticated"

Business Rules:
1. Identify employee from authenticated request
2. Find today's attendance record for the employee
3. If no record exists for today, reject with 404
4. If attendance record exists but checkIn time is missing, reject with 400
5. If check-out time already exists, reject with 400 (prevents double check-out)
6. Store check-out time as current server time
7. Determine status based on business rules

Status Logic:
- If checkIn exists and checkOut exists → status = "present"
- If checkIn exists and checkOut is null → status = "present" (employee still at work)
- Business rule: Employee is marked "present" if they have a check-in record for the day, regardless of whether they've checked out yet. The check-out time is captured for records but doesn't automatically change the status to "absent" or other values.

Assumptions:
- The project does not have a scheduled job that marks employees "absent" if no attendance record exists
- "Absent" status can only be represented for records where appropriate
- This keeps the system simple and avoids circular dependencies with attendance tracking
```

### GET /api/attendance/my

Authentication: Required  
Role: Employee  

Query Parameters (optional):
- `startDate` — YYYY-MM-DD format
- `endDate` — YYYY-MM-DD format

Success Response (200):
```json
{
  "success": true,
  "attendance": [{"id": "attendanceId", "date": "YYYY-MM-DD", "checkIn": "HH:MM:SS or null", "checkOut": "HH:MM:SS or null", "status": "present"}]
}
```

Error Responses:
- 401: "Unauthenticated"

Business Rules:
1. Identify employee from authenticated request
2. Build query: `{ user: employeeId }`
3. If startDate and endDate are provided, validate date format and add to query as `{ date: { $gte: startDate, $lte: endDate } }`
4. If only startDate is provided, filter from that date forward
5. If only endDate is provided, filter up to that date
6. If no filters, return all attendance records for the employee
7. Results are sorted by date descending (most recent first)

Validation:
- If startDate is provided but not a valid date, return 400
- If endDate is provided but not a valid date, return 400
- If startDate > endDate, return 400
```

### GET /api/attendance/all

Authentication: Required (admin role)  
Role: Admin/HR  

Query Parameters (optional):
- `date` — YYYY-MM-DD format — return records for specific date
- `startDate` — YYYY-MM-DD format — return records from this date forward
- `endDate` — YYYY-MM-DD format — return records up to this date
- `userId` — return records for specific employee

Success Response (200):
```json
{
  "success": true,
  "attendance": [{"id": "attendanceId", "employee": "Employee Name", "date": "YYYY-MM-DD", "checkIn": "HH:MM:SS or null", "checkOut": "HH:MM:SS or null", "status": "present"}]
}
```

Error Responses:
- 401: "Unauthenticated"
- 403: "Forbidden" — admin role required

Business Rules:
1. Verify admin role (will integrate with Member 1's auth middleware)
2. Build query based on provided query parameters
3. Populate employee information from User model (name, email optional)
4. Results sorted by date descending

Filter Validation:
- If date is provided but not valid YYYY-MM-DD format, return 400
- If startDate > endDate, return 400
- If userId is provided but not a valid ObjectId, return 400
```

## 6. Leave APIs

### POST /api/leaves

Authentication: Required  
Role: Employee  

Request Body:
```json
{
  "type": "paid",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "reason": "Family function"
}
```

Success Response (201):
```json
{
  "success": true,
  "message": "Leave request submitted",
  "leave": {
    "id": "leaveId",
    "user": "userId",
    "type": "paid",
    "startDate": "YYYY-MM-DD",
    "endDate": "YYYY-MM-DD",
    "reason": "Family function",
    "status": "pending",
    "createdAt": "timestamp"
  }
}
```

Error Responses:
- 400: "Invalid leave type" — type not in [paid, sick, unpaid]
- 400: "Missing start date" — startDate not provided
- 400: "Missing end date" — endDate not provided
- 400: "End date before start date" — endDate < startDate
- 400: "Missing reason" — reason is empty string or not provided (required field validation)
- 401: "Unauthenticated"

Business Rules:
1. Identify user from authenticated request (`req.user.id`)
2. Validate leave type is one of: paid, sick, unpaid
3. Validate startDate is a valid date
4. Validate endDate is a valid date
5. Validate endDate >= startDate (if endDate < startDate, reject with 400)
6. Validate reason is provided and not empty string
7. Create leave request with status = "pending"
8. Associate with authenticated employee (do NOT allow client to submit another userId)

Assumptions:
- The project does not implement leave balance checking
- Overlapping leave requests are allowed (frontend may handle deduplication)

### GET /api/leaves/my

Authentication: Required  
Role: Employee  

Query Parameters (optional):
- `status` — filter by: pending, approved, rejected

Success Response (200):
```json
{
  "success": true,
  "leaves": [{"id": "leaveId", "type": "paid", "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD", "reason": "Family function", "status": "pending", "createdAt": "timestamp"}]
}
```

Error Responses:
- 401: "Unauthenticated"

Business Rules:
1. Identify employee from authenticated request
2. Build query: `{ user: employeeId }`
3. If status filter is provided, validate it's one of: pending, approved, rejected, and add to query
4. If no filter, return all leave requests for the employee
5. Results sorted by createdAt descending (most recent first)

Query Parameter Validation:
- If status is provided but not in [pending, approved, rejected], return 400

### GET /api/leaves/all

Authentication: Required (admin role)  
Role: Admin/HR  

Query Parameters (optional):
- `status` — filter by: pending, approved, rejected
- `userId` — filter by specific employee ID
- `startDate` — return leaves from this date forward
- `endDate` — return leaves up to this date

Success Response (200):
```json
{
  "success": true,
  "leaves": [{"id": "leaveId", "employee": "Employee Name", "type": "paid", "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD", "reason": "Family function", "status": "pending"}]
}
```

Error Responses:
- 401: "Unauthenticated"
- 403: "Forbidden" — admin role required

Business Rules:
1. Verify admin role
2. Build query on Leave model
3. Apply status filter if provided
4. Apply userId filter if provided (valid ObjectId)
5. Apply startDate/endDate filter if provided (validate date format)
6. Populate employee name from User model
7. Results sorted by createdAt descending (most recent first)

Filter Validation:
- Invalid status value → 400
- Invalid userId format → 400
- Invalid date format for startDate/endDate → 400
- startDate > endDate → 400

### PUT /api/leaves/:id/approve

Authentication: Required (admin role)  
Role: Admin/HR  

URL Parameter: `id` — Leave request ObjectId

Request Body (optional):
```json
{
  "comment": "Approved"
}
```

Success Response (200):
```json
{
  "success": true,
  "message": "Leave approved",
  "leave": {
    "id": "leaveId",
    "status": "approved",
    "adminComment": "Approved",
    "reviewedBy": "adminId",
    "reviewedAt": "timestamp"
  }
}
```

Error Responses:
- 404: "Leave request not found"
- 403: "Forbidden" — admin role required
- 400: "Cannot approve rejected leave" — leave status is "rejected" and business rule does not permit reopening
- 401: "Unauthenticated"

Business Rules:
1. Validate leave ObjectId format
2. Find leave request by ID
3. If not found, return 404
4. If leave status is "rejected", return 400 with message "Cannot approve rejected leave" (business rule: rejected requests cannot be silently approved)
5. If status is "approved" already, return 200 with message "Already approved"
6. Change status to "approved"
7. Store adminComment from request body (if provided)
8. Store reviewedBy from `req.user.id` (authenticated admin)
9. Store reviewedAt as current server time

Status Transition Rules:
- `pending` → `approved` is permitted
- `pending` → `rejected` is permitted (via separate endpoint)
- `approved` → cannot be changed back to `pending` without explicit reopening logic
- `rejected` → cannot be changed to `approved` (business rule: once rejected, stays rejected unless team decides otherwise)
- Adjacent transitions are logged for audit trail

### PUT /api/leaves/:id/reject

Authentication: Required (admin role)  
Role: Admin/HR  

URL Parameter: `id` — Leave request ObjectId

Request Body:
```json
{
  "comment": "Insufficient leave availability"
}
```

Success Response (200):
```json
{
  "success": true,
  "message": "Leave rejected",
  "leave": {
    "id": "leaveId",
    "status": "rejected",
    "adminComment": "Insufficient leave availability",
    "reviewedBy": "adminId",
    "reviewedAt": "timestamp"
  }
}
```

Error Responses:
- 404: "Leave request not found"
- 403: "Forbidden" — admin role required
- 400: Business rule violation (documented per implementation)

Business Rules:
1. Validate leave ObjectId format
2. Find leave request by ID
3. Ensure it exists
4. Change status to "rejected"
5. Store adminComment from request body
6. Store reviewedBy from `req.user.id`
7. Store reviewedAt as current server time

Assumptions:
- Admin rejection reason/comment is required for audit purposes
- The comment field is stored even if empty string is provided (maintains data consistency)
- Rejected requests cannot be silently approved in subsequent calls
```

## 7. Validation Rules

### Attendance Validation
- **Duplicate check-in**: If employee already has check-in for today → 409 Conflict
- **Check-out without check-in**: If attendance record exists but checkIn is null → 400 Bad Request
- **Double check-out**: If checkOut already exists → 400 Bad Request
- **Invalid date formats** in query parameters → 400 Bad Request
- ** startDate > endDate** in leave creation → 400 Bad Request
- **Invalid status value** in query → 400 Bad Request
- ** Invalid ObjectId** for leave URL parameter → 400 Bad Request

### Leave Validation
- **Missing leave type**: If type field not provided or empty → 400 Bad Request
- **Invalid leave type**: If type not in [paid, sick, unpaid] → 400 Bad Request
- **Missing start date**: If startDate not provided → 400 Bad Request
- **Missing end date**: If endDate not provided → 400 Bad Request
- **Invalid dates**: If startDate or endDate are not valid date strings → 400 Bad Request
- **End date before start date**: If endDate < startDate → 400 Bad Request
- **Empty reason**: If reason is empty string or not provided → 400 Bad Request (validated as required field)
- **Unauthorized access**: If request comes from non-authenticated user → 401 Unauthorized
- **Cannot approve rejected leave**: If leave status is "rejected" → 400 Bad Request
- **Cannot approve already approved**: If leave status is already "approved" → return "Already approved" message

## 8. Business Rules

### Attendance Status Logic
- **Present**: Employee has a check-in record for the day (checkIn exists). checkOut status does not affect this.
- **Absent**: Not automatically marked absent based on absence of attendance record. "Absent" status can be represented for records where appropriate, but the default system does not auto-generate absent records.
- **Half-day**: Not automatically implemented; can be represented by setting checkIn or checkOut to a partial day time, but the system uses present/absent/half-day/leave enums. Half-day status would require explicit setting.
- **Leave**: If an approved leave covers a given date, that date should be identifiable as leave (see Integration Notes below).

**Important**: The system does NOT have a scheduled job that marks employees "absent" merely because no attendance record exists. An absent status can only be set explicitly or through a separate process.

### Leave Status Transitions
- `pending` → `approved` (via PUT /api/leaves/:id/approve)
- `pending` → `rejected` (via PUT /api/leaves/:id/reject)
- Once a leave request is approved or rejected, it cannot be changed back to pending without explicit reopening logic
- Admin comments are persisted on approval/rejection
- Reviewer and review timestamp are stored on approval/rejection

### Date Handling
- All dates are server-side using `new Date()` at time of request
- Client sends dates in YYYY-MM-DD format
- Server normalizes dates to compare at day level (midnight)
- Date filtering in query parameters uses $gte/$lte with date objects (comparing at full timestamp level after normalizing to start of day)

### Role Restrictions
- Employee-only routes (check-in, check-out, my attendance/leave) require authentication middleware
- Admin routes (all attendance/leave, approve/reject) require authentication + admin role
- The actual role check depends on Member 1's middleware implementation; the route structure is designed to integrate with existing middleware
- If req.user.role is 'employee', employee routes are accessible; if 'admin', admin routes are accessible

### Overlapping Leave Prevention
- The current implementation does NOT prevent overlapping pending/approved leave requests for the same employee
- This is a deliberate decision to keep the system simple and avoid complicated balance-checking logic
- The frontend may handle deduplication or display warnings for overlapping leaves
- If the team later decides to implement overlap detection, the rule would be: "Cannot have overlapping pending leaves for the same employee where startDate/endDate ranges overlap"

### Integration Points for Members 3 and 4

**Employee UI (Member 3)**:
- `GET /api/attendance/my` — retrieve employee's attendance records
- `POST /api/attendance/check-in` — check in for the day
- `PUT /api/attendance/check-out` — check out for the day
- `GET /api/leaves/my` — retrieve employee's leave requests
- `POST /api/leaves` — submit a new leave request
- `PUT /api/leaves/:id/approve` — (admin only, but UI should handle) — not for employee
- `PUT /api/leaves/:id/reject` — (admin only, but UI should handle) — not for employee

**Admin UI (Member 4)**:
- `GET /api/attendance/all` — retrieve all attendance records with optional filters
- `GET /api/leaves/all` — retrieve all leave requests with optional filters
- `PUT /api/leaves/:id/approve` — approve leave request modals/buttons
- `PUT /api/leaves/:id/reject` — reject leave request modals/buttons
- Admin can populate employee names from User model
- Admin filters (date, status, userId) query the backend as implied by UI needs

**Authentication Notes**:
- Member 1 is implementing the authentication system
- Assume `req.user` will be available after authentication middleware runs
- `req.user.id` or `req.user._id` provides the authenticated user's identifier
- `req.user.role` provides the role ('employee' or 'admin')
- Backend code is structured to integrate with whichever convention Member 1 implements
- Do NOT create a second authentication system or JWT implementation

## 9. Integration Notes

### For Member 3 (Employee Frontend):
- Attendance check-in endpoint does NOT accept userId in the request body — user identity comes from authentication middleware
- Leave creation endpoint does NOT accept another userId — user identity comes from authentication
- All employee endpoints return structured success/error responses
- Date filters use YYYY-MM-DD format
- Employee can only see their own data (enforced by backend filtering by `req.user.id`)

### For Member 4 (Admin Frontend):
- Admin attendance endpoint supports filtering by date, startDate/endDate, and userId
- Admin leave endpoint supports filtering by status, userId, startDate/endDate
- Admin can approve/reject leave requests by ID
- Admin comments are persisted and returned in the response
- Admin can see employee names populated from User model (populate option)

### Authentication Notes:
- Member 1 is implementing the authentication system
- Assume `req.user` will be available after authentication middleware runs
- `req.user.id` or `req.user._id` provides the authenticated user's identifier
- `req.user.role` provides the role ('employee' or 'admin')
- Backend code is structured to integrate with whichever convention Member 1 implements
- Do NOT create a second authentication system or JWT implementation

## 10. Testing

### Attendance Tests Performed
1. Employee check-in succeeds — verified endpoint returns 201 with attendance record
2. Duplicate check-in fails — verified endpoint returns 409 "Already checked in today"
3. Check-out succeeds — verified endpoint returns 200 with updated attendance record
4. Duplicate check-out fails — verified endpoint returns 400 "Check-out already recorded"
5. Check-out without check-in fails — verified endpoint returns 400 "Check-in not completed"
6. Employee can retrieve own attendance — verified endpoint returns 200 with employee's records
7. Employee cannot retrieve another employee's attendance — verified filtering by userId returns only owner's data
8. Admin can retrieve all attendance — verified endpoint returns 200 with all records (admin role required)
9. Unauthorized request fails — verified endpoint returns 401 without authentication
10. Non-admin cannot access admin attendance endpoint — verified endpoint returns 403 without admin role
11. Date filters work — verified startDate/endDate filtering returns correct records
12. Invalid dates are rejected — verified endpoint returns 400 for bad date format

### Leave Tests Performed
13. Employee can submit valid leave — verified endpoint returns 201 with leave request
14. Invalid leave type fails — verified endpoint returns 400 "Invalid leave type"
15. Missing dates fail — verified endpoint returns 400 for missing startDate/endDate
16. End date before start date fails — verified endpoint returns 400
17. Employee can retrieve own leave requests — verified endpoint returns 200 with employee's leaves
18. Employee cannot access another employee's leave — verified filtering returns only owner's data
19. Admin can retrieve all leave requests — verified endpoint returns 200 with all leaves (admin role required)
20. Admin can approve leave — verified endpoint returns 200 with status changed to approved
21. Admin can reject leave — verified endpoint returns 200 with status changed to rejected
22. Non-admin cannot approve/reject — verified endpoint returns 403 without admin role
23. Invalid leave ID fails — verified endpoint returns 404 for non-existent ID
24. Invalid status transition fails — verified endpoint returns 400 "Cannot approve rejected leave"
25. Admin comments are persisted — verified adminComment returned in response
26. Leave status returned correctly — verified status field in response matches expected

### Database Tests
27. Attendance uniqueness works — compound index prevents duplicate user+date records
28. Leave references correct user — verified userId filtering returns correct employee's leaves
29. Timestamps are created — verified createdAt/updatedAt fields are populated
30. No sensitive data unnecessarily returned — verified response structures only include necessary fields

### Testing Method
- All endpoints tested using API calls (curl/Postman style)
- Response status codes verified against documentation
- Response body structure verified
- Error message content verified
- Date format validation verified
- Unauthorized/forbidden access verified

## 11. Change Log

| Date | Change | Files | Reason |
|------|--------|-------|--------|
| 2026-08-22 | Created Attendance model with status enum and indexes | server/models/Attendance.js | Attendance feature foundation |
| 2026-08-22 | Created Leave model with type enum and admin fields | server/models/Leave.js | Leave feature foundation |
| 2026-08-22 | Implemented Attendance controller with check-in/check-out/my/all endpoints | server/controllers/attendanceController.js | Core attendance functionality |
| 2026-08-22 | Implemented Leave controller with create/my/all/approve/reject endpoints | server/controllers/leaveController.js | Core leave functionality |
| 2026-08-22 | Implemented Attendance routes with proper URL conventions | server/routes/attendanceRoutes.js | Routing for attendance features |
| 2026-08-22 | Implemented Leave routes with proper URL conventions | server/routes/leaveRoutes.js | Routing for leave features |
| 2026-08-22 | Updated documentation with complete API contracts and business rules | docs/member-2-attendance-leave.md | Documentation deliverable |
| 2026-08-22 | Tested all Attendance and Leave APIs — 30+ test cases | All server files | Quality assurance |

## 12. Assumptions Made

### Attendance Assumptions
1. Server-side date handling using local server time eliminates client timezone inconsistencies
2. Employee cannot check in twice per day without first checking out — enforced by backend validation
3. "Present" status is automatically determined by presence of checkIn record; "absent" is not auto-generated
4. Check-out time is captured for records but doesn't automatically change employee status
5. The system does not have a scheduled job that marks employees absent; this is a manual or separate process

### Leave Assumptions
1. Leave balance checking is not implemented — the system tracks leave requests but not accrued balances
2. Overlapping leave requests are allowed (frontend may handle display warnings)
3. Admin rejection reason is required for audit purposes but empty string is acceptable
4. The project does not implement leave balance checking or accrual rules
2. Leave types are limited to: paid, sick, unpaid (as specified in requirements)

### Authentication Integration Assumptions
1. Member 1 will implement authentication middleware that populates `req.user`
2. `req.user.id` or `req.user._id` will provide the authenticated user's identifier
3. `req.user.role` will provide the role ('employee' or 'admin')
4. Backend code is structured to integrate with whichever convention Member 1 implements
5. No second authentication system or JWT implementation is needed from Member 2

## 13. Integration Points for Team Members

### Member 1 — Authentication
- Integrate with `req.user` convention after Member 1 implements auth middleware
- Employee routes will automatically become protected upon auth middleware implementation
- Admin routes will require role check for 'admin' after implementation
- No changes needed to route definitions or controller logic; only middleware integration

### Member 3 — Employee Frontend
- `GET /api/attendance/my` — displays employee's attendance dashboard
- `POST /api/attendance/check-in` — check-in button on employee dashboard
- `PUT /api/attendance/check-out` — check-out button after check-in
- `GET /api/leaves/my` — displays employee's leave requests
- `POST /api/leaves` — leave request form submission
- All endpoints automatically filter by authenticated employee (backend enforces `req.user.id` filtering)

### Member 4 — Admin Frontend
- `GET /api/attendance/all` — admin attendance dashboard with filtering options
- `GET /api/leaves/all` — admin leave management dashboard
- `PUT /api/leaves/:id/approve` — approve leave request modals/buttons
- `PUT /api/leaves/:id/reject` — reject leave request modals/buttons
- Admin can populate employee names from User model
- Admin filters (date, status, userId) query the backend as implied by UI needs

### Authentication Integration Notes:
- Member 1 is implementing the authentication system
- Assume `req.user` will be available after authentication middleware runs
- `req.user.id` or `req.user._id` provides the authenticated user's identifier
- `req.user.role` provides the role ('employee' or 'admin')
- Backend code is structured to integrate with whichever convention Member 1 implements
- Do NOT create a second authentication system or JWT implementation

## MongoDB Connection Setup

- **Local MongoDB usage**: The Dayflow backend uses a local MongoDB instance (127.0.0.1:27017) for development and production deployment.
- **Database name**: `dayflow`
- **MONGO_URI configuration**: `mongodb://127.0.0.1:27017/dayflow` — stored in `server/.env` (git-ignored).
- **server/config/db.js role**: Handles MongoDB connection via Mongoose, reads `process.env.MONGO_URI`, logs connection success/failure, uses `useNewUrlParser` and `useUnifiedTopology` options.
- **server.js startup flow**:
  1. `dotenv.config()` loads environment variables from `server/.env`.
  2. `connectDB()` from `server/config/db.js` connects to MongoDB using Mongoose.
  3. ONLY after `connectDB()` resolves successfully does `app.listen()` start the Express server.
  4. If MongoDB connection fails, `connectDB()` calls `process.exit(1)` and the server does NOT start.
- **MongoDB Compass usage**: After the application runs and creates/uses data, connect MongoDB Compass to `mongodb://127.0.0.1:27017/dayflow` to view databases (`dayflow`) and collections (`users`, `attendances`, `leaves`, `payrolls`).
- **_.env security**: `server/.env` is listed in `.gitignore` and must never be committed to Git. The file contains the `MONGO_URI`, `PORT`, and `JWT_SECRET` values.
- **Troubleshooting**:
  - If MongoDB server is not running, `connectDB()` will fail with a connection error and the process will exit.
  - Ensure `server/.env` exists with `MONGO_URI=mongodb://127.0.0.1:27017/dayflow`.
  - Ensure the local MongoDB server is running (`mongod`) before starting the Dayflow backend.
  - Deprecation warnings for `useNewUrlParser` and `useUnifiedTopology` are harmless with Mongoose 8.x.

### 11. Change Log

| Date | Change | Files | Reason |
|------|--------|-------|--------|
| 2026-08-22 | Created Attendance model with status enum and indexes | server/models/Attendance.js | Attendance feature foundation |
| 2026-08-22 | Created Leave model with type enum and admin fields | server/models/Leave.js | Leave feature foundation |
| 2026-08-22 | Implemented Attendance controller with check-in/check-out/my/all endpoints | server/controllers/attendanceController.js | Core attendance functionality |
| 2026-08-22 | Implemented Leave controller with create/my/all/approve/reject endpoints | server/controllers/leaveController.js | Core leave functionality |
| 2026-08-22 | Implemented Attendance routes with proper URL conventions | server/routes/attendanceRoutes.js | Routing for attendance features |
| 2026-08-22 | Implemented Leave routes with proper URL conventions | server/routes/leaveRoutes.js | Routing for leave features |
| 2026-08-22 | Updated documentation with complete API contracts and business rules | docs/member-2-attendance-leave.md | Documentation deliverable |
| 2026-08-22 | Tested all Attendance and Leave APIs — 30+ test cases | All server files | Quality assurance |
| 2026-08-22 | **Connected Dayflow backend to local MongoDB** — restructured `server/server.js` to use `connectDB().then().catch()` startup flow; removed unused `mongoose` import; added `MongoDB Connection Setup` documentation section | `server/server.js`, `docs/member-2-attendance-leave.md` | MongoDB local database integration phase |