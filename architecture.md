# Dayflow Architecture

## Overview

Dayflow is a full-stack Human Resource Management System built with a React/Vite frontend and Node.js/Express backend, separated into distinct client and server directories for team parallel development.

## Technology Stack

### Frontend

- **React** - UI library
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Tailwind CSS** - Styling (configured with Vite)

### Backend

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **bcryptjs** - Password hashing
- **jsonwebtoken** - Authentication tokens

### Development Tools

- **nodemon** - Development server with auto-restart
- **concurrently** - Run frontend and backend together

## Project Structure

```
dayflow/
├── client/                    # React Vite Frontend
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── assets/           # Images, fonts, etc.
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   │   ├── employee/     # Employee-facing pages
│   │   │   │   ├── EmployeeDashboard.jsx
│   │   │   │   ├── Profile.jsx
│   │   │   │   ├── Attendance.jsx
│   │   │   │   ├── Leave.jsx
│   │   │   │   └── Payroll.jsx
│   │   │   └── admin/        # Admin-facing pages
│   │   │       ├── AdminDashboard.jsx
│   │   │       ├── Employees.jsx
│   │   │       ├── AdminAttendance.jsx
│   │   │       ├── LeaveRequests.jsx
│   │   │       └── AdminPayroll.jsx
│   │   ├── layouts/          # Page layouts
│   │   │   ├── EmployeeLayout.jsx
│   │   │   └── AdminLayout.jsx
│   │   ├── services/         # API service modules
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── userService.js
│   │   │   ├── attendanceService.js
│   │   │   ├── leaveService.js
│   │   │   └── payrollService.js
│   │   ├── context/          # React context (AuthContext)
│   │   ├── routes/           # Route configuration (AppRoutes.jsx)
│   │   ├── App.jsx           # Root component
│   │   ├── main.jsx          # Entry point
│   │   └── index.css         # Base styles
│   ├── .env.example          # Frontend environment vars
│   ├── package.json          # Client dependencies
│   └── vite.config.js        # Vite configuration
│
├── server/                    # Node.js Express Backend
│   ├── config/               # Configuration files
│   │   └── db.js             # MongoDB connection config
│   ├── controllers/          # Request handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── attendanceController.js
│   │   ├── leaveController.js
│   │   └── payrollController.js
│   ├── models/               # Mongoose schemas
│   │   ├── User.js
│   │   ├── Attendance.js
│   │   ├── Leave.js
│   │   └── Payroll.js
│   ├── routes/               # API route definitions
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── attendanceRoutes.js
│   │   ├── leaveRoutes.js
│   │   └── payrollRoutes.js
│   ├── middleware/           # Express middleware
│   │   ├── authMiddleware.js
│   │   ├── roleMiddleware.js
│   │   └── errorMiddleware.js
│   ├── utils/                # Utility functions
│   │   └── generateToken.js
│   ├── .env.example          # Backend environment vars
│   ├── server.js             # Entry point server
│   └── package.json          # Server dependencies
│
├── .gitignore                # Git ignore rules
├── README.md                 # Project documentation
├── package.json              # Root package.json with concurrently scripts
└── architecture.md           # This file
```

## Frontend Architecture

### Component Organization

- **Pages** - Full page components for each view (employee dashboard, admin views, auth)
- **Layouts** - Page wrappers defining common structure (EmployeeLayout, AdminLayout)
- **Services** - API abstraction layer communicating with backend endpoints
- **Context** - React context for global state (AuthContext)
- **Routes** - Route configuration mapping URLs to components

### Routing Structure

```
/              -> Login
/login         -> Login page (Auth entry point)
/register      -> Register page

/employee/dashboard   -> Employee Dashboard (employee-facing)
/employee/profile     -> Profile
/employee/attendance  -> Attendance
/employee/leave       -> Leave
/employee/payroll     -> Payroll

/admin/dashboard      -> Admin Dashboard (admin-facing)
/admin/employees      -> Employees Management
/admin/attendance     -> Attendance Review
/admin/leaves         -> Leave Requests Review
/admin/payroll        -> Payroll Review
```

**Note**: `/` routes to Login authentication page. Authentication guards will be implemented in a future phase. Current routing supports parallel development of employee and admin sections.

### Service Layer

Each domain has its own service module (`api.js` base URL + service file):

- `authService.js` - Login/register operations
- `userService.js` - User profile operations
- `attendanceService.js` - Attendance logging and retrieval
- `leaveService.js` - Leave request management
- `payrollService.js` - Payroll data retrieval

### Styling Approach

- Tailwind CSS configured with Vite
- Utility-first CSS for rapid UI development
- Consistent component patterns across employee and admin sections

## Backend Architecture

### API Design

All API routes are prefixed with `/api/`. Following REST conventions, here are the planned endpoint contracts:

#### Authentication

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/me
```

#### Users

```text
GET /api/users/profile
PUT /api/users/profile
GET /api/users
GET /api/users/:id
PUT /api/users/:id
```

#### Attendance

```text
POST /api/attendance/check-in
PUT  /api/attendance/check-out
GET  /api/attendance/my
GET  /api/attendance/all
```

#### Leave

```text
POST /api/leaves
GET  /api/leaves/my
GET  /api/leaves/all
PUT  /api/leaves/:id/approve
PUT  /api/leaves/:id/reject
```

#### Payroll

```text
GET /api/payroll/my
GET /api/payroll/all
GET /api/payroll/:userId
PUT /api/payroll/:userId
```

### Route Middleware Pipeline

Each request flows through:

1. `express.json()` - Parse JSON bodies
2. `cors()` - Enable CORS
3. Route-specific logic
4. `errorMiddleware.js` - Centralized error handling

### Model Schemas

Mongoose schemas define the data structure for each domain:

- **User** - name, email, password (hashed), role, isActive, timestamps
- **Attendance** - user reference, date, checkIn, checkOut, timestamps
- **Leave** - user reference, type, startDate, endDate, status, reason, timestamps
- **Payroll** - user reference, month, basicSalary, allowances, deductions, netPay, timestamps

### Controller Pattern

Each controller exports functions corresponding to HTTP methods/endpoints. Currently placeholders returning JSON status messages, ready for full implementation.

### Error Handling

Centralized error middleware catches errors and returns appropriate JSON responses with status codes.

## Development Workflow

### Running the Project

```bash
# From root
npm run dev
# Starts both frontend (Vite) and backend (nodemon) concurrently

# Or separately
cd client && npm run dev    # Frontend on http://localhost:5173
cd server && npm run dev    # Backend on http://localhost:5000
```

### Code Division for Team

The project is structured so four developers can work independently:

1. **Developer 1** - Employee pages + EmployeeLayout + employee services
2. **Developer 2** - Admin pages + AdminLayout + admin services
3. **Developer 3** - Authentication + AuthContext + API services
4. **Developer 4** - Backend controllers + models + API routes + middleware

Each developer can modify their section without affecting others' work due to clear separation between client and server, and within each section by feature domain.

### API Contract

All frontend services communicate with backend via the `api` Axios instance with base URL from `VITE_API_URL` environment variable (default: `http://localhost:5000/api`).

### State Management

- **AuthContext** - Global authentication state (user, login, logout)
- **No global state management library** - Keeping it simple for hackathon phase
- **Component state** - React useState/useEffect for local page state

## Future Implementation Phases

### Phase 1 - Authentication (Planned)

- JWT implementation in authController
- bcrypt password hashing in User model
- Auth guards (protect, authorize middleware)
- Protected routes in AppRoutes

### Phase 2 - Business Logic

- Attendance tracking logic
- Leave request approval workflow
- Payroll calculations
- Admin approval system

### Phase 3 - UI Enhancement

- Full Tailwind CSS styling
- Component refinements
- Form validations
- Loading and error states

### Phase 4 - Testing & Deployment

- Unit and integration tests
- MongoDB connection setup
- Environment configuration
- Production builds