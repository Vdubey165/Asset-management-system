# Backend - Auth + Role-Based Dashboards

Node/Express + MySQL. Layered as routes → controllers → services → repositories.

## Setup

```bash
cd backend
npm install
cp .env.example .env      # then fill in your MySQL password etc.
```

## Database

```bash
mysql -u root -p < db/schema.sql
```

## Seed 3 test users (Admin, Asset Manager, Employee)

```bash
npm run seed
```

Login with:
- `admin` / `Admin@123`
- `assetmgr` / `AssetMgr@123`
- `employee1` / `Employee@123`

## Run

```bash
npm run dev      # nodemon, auto-restart
# or
npm start
```

Server runs on `http://localhost:5000`.

## Structure

```
config/db.js                    MySQL connection pool
db/schema.sql                   Users + LoginLogs tables

repositories/                   Raw SQL only, no business logic
  userRepository.js
  loginLogRepository.js

services/                       Business logic only, no SQL and no req/res
  authService.js                 credential checks, calls repositories
  dashboardService.js            assembles data for each role's dashboard

controllers/                    Thin HTTP layer - reads req, calls a service, sends res
  authController.js
  dashboardController.js

middleware/auth.js              isAuthenticated + authorizeRoles guards
routes/                         URL to controller mapping
utils/AppError.js               error class carrying an HTTP status code
scripts/seedUsers.js            creates the 3 starter accounts
```

Each layer only talks to the one directly below it: controllers call services,
services call repositories, repositories touch the database. This keeps any one
file's job narrow - e.g. swapping how a user is looked up only touches
`userRepository.js`, nothing above it.

## API Endpoints

| Method | Route                        | Access                    | Description                          |
|--------|-------------------------------|----------------------------|---------------------------------------|
| POST   | /api/auth/login                | Public                     | Login with username/email + password |
| POST   | /api/auth/logout               | Logged-in                  | Destroys session                     |
| GET    | /api/auth/me                   | Logged-in                  | Returns current session user         |
| GET    | /api/dashboard                 | Any logged-in role         | Generic welcome payload              |
| GET    | /api/dashboard/admin           | Admin only                 | User list + recent login logs        |
| GET    | /api/dashboard/asset-manager   | Admin, Asset Manager       | Placeholder for the Assets module    |
| GET    | /api/dashboard/employee        | Any role                   | Placeholder for the Assets module    |

## Notes

- Passwords are hashed with bcrypt, never stored in plaintext.
- SQL queries use prepared statements (`?` placeholders) - no string concatenation.
- Every login attempt (success or failure) is written to `LoginLogs`, including IP and browser.
- Sessions are cookie-based (`express-session`); the React frontend must send requests with `credentials: 'include'`.
- Errors thrown as `AppError(message, statusCode)` from a service carry their own status code
  through to the response; anything else falls back to a generic 500.
