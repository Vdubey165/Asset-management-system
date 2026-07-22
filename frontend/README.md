# Frontend - Login + Role Dashboards

React + Vite. Talks to the Node/Express backend via cookie-based sessions.

## Setup

```bash
cd frontend
npm install
cp .env.example .env       # point VITE_API_URL at your backend if not localhost:5000
npm run dev
```

Runs on `http://localhost:3000`. Make sure the backend is running on `http://localhost:5000`
(CORS in the backend is already configured to allow this origin with credentials).

## Structure

```
src/
  api/client.js              fetch wrapper, all API calls in one place
  context/AuthContext.jsx    session state, login/logout, "am I logged in" check on load
  components/
    ProtectedRoute.jsx       redirects to /login if no session, or to the right
                              dashboard if the role doesn't match the route
    Sidebar.jsx, Topbar.jsx  shared shell
    StatCard.jsx             stat cards + empty states
    icons.jsx                small local SVG icon set
  pages/
    Login.jsx
    AdminDashboard.jsx        user list + login activity log (pulls real data)
    AssetManagerDashboard.jsx placeholder stat cards, wired for Task 2
    EmployeeDashboard.jsx     placeholder for assigned assets, wired for Task 2
  styles/
    tokens.css     colors, type scale, spacing - single source of truth
    global.css     resets
    login.css
    dashboard.css
```

## Design notes

- Palette: deep navy + muted slate gray, one green/amber/red accent set for status.
  Kept deliberately quiet - this is a tool people use for hours, not a landing page.
- Type: Inter for interface text, IBM Plex Mono for usernames/IDs/timestamps
  (ties into the asset-tag numbering the rest of the system will use).
- Sidebar nav changes per role (Admin / Asset Manager / Employee); the route guard
  in `ProtectedRoute.jsx` enforces this server-side too, not just visually.
- Admin dashboard pulls real data from `/api/dashboard/admin`. The other two
  dashboards are placeholders styled the same way, ready to wire up once the
  Assets table exists.
