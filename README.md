# Dayflow

Human Resource Management System

## Project Structure

* `client` = React frontend
* `server` = Node/Express backend

## Technology Stack

* **Frontend**: React, Vite, React Router, Axios, Tailwind CSS
* **Backend**: Node.js, Express.js, MongoDB, Mongoose, bcryptjs, jsonwebtoken
* **Authentication**: JWT, bcryptjs (planned)
* **Database**: MongoDB

## Architecture

See [architecture.md](architecture.md) for detailed system architecture, component organization, **corrected routing** ( `/` → Login), planned API REST contracts, domain separation guidelines, and development workflow.

### Highlighted Corrections in architecture.md

1. **Root Routing**: `/` now renders `Login` component (not `EmployeeDashboard`) - routing supports parallel employee/admin development
2. **API Contracts**: Full planned REST endpoints for Authentication (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`), Users, Attendance, Leave, and Payroll resources
3. **Domain Separation**: Frontend `api.js` contains only Axios base configuration; domain-specific API calls belong in corresponding service files (`authService.js`, `attendanceService.js`, etc.). Backend maintains distinct `models/`, `controllers/`, and `routes/` directories - not combined into single files.
4. **No Business Logic**: Placeholders only - JWT authentication, bcrypt password hashing, registration/login logic, and CRUD operations to be implemented in subsequent task phases. Controllers return status messages `"will implement later"`.
5. **Team Division**: Previous suggested division (Dev1→Employee, Dev2→Admin, Dev3→Auth, Dev4→Entire backend) avoided. Structure balanced so all four developers can work independently on separate feature domains without backend bottlenecks.

**Project Status**: Foundation complete. All 10 task corrections applied. Ready for four developers to begin parallel implementation division.

## Running the Project

### Frontend

```bash
cd client
npm install
npm run dev
```

### Backend

```bash
cd server
npm install
npm run dev
```

Or use `npm run dev` from the root to start both frontend and backend concurrently with `concurrently`.

## License

MIT