# Threshold Alerts: Frontend

React + TypeScript + Vite frontend for the
[Threshold_Alert_Backend](https://github.com/Harishvibes/Threshold_Alert_Backend) Spring Boot API.
Admins define numeric limits for any metric, operators submit readings, and the system records an alert whenever a reading breaches a limit.

---

## Live Links

| Resource | URL |
|---|---|
| **Live Frontend** | [https://thresholdmanagement.vercel.app/](https://thresholdmanagement.vercel.app/) |
| **Live Backend** | [https://threshold-management.onrender.com/](https://threshold-management.onrender.com/) |
| **Backend Repository** | [Threshold_Alert_Backend](https://github.com/Harishvibes/Threshold_Alert_Backend) |

> The backend runs on Render's free tier, so the first request after a period of inactivity can take up to a minute.

---

## Features

| Role | Screens |
|---|---|
| **Admin** | Overview, create / edit / deactivate / reactivate threshold rules, view all alerts (filter by type and metric) |
| **Operator** | Overview, submit a reading (live range gauge with instant result), my readings, my alerts (filter by type), read-only rules |

- Sign in and register. Operator is the default role; Admin registration needs the backend's `ADMIN_REGISTRATION_KEY`.
- Automatic token refresh: access tokens expire after 15 minutes by default, and the app renews them with the refresh token and retries the request.
- Role-based routing, so each user only sees the screens for their role.
- Responsive layout, including the sign-in and register pages.

## Tech Stack

- **React 19** with **TypeScript**
- **Vite** (dev server and build)
- **React Router** (client-side routing)
- Plain CSS (`styles.css`), with Playfair Display, Bricolage Grotesque and Instrument Sans via Fontsource
- Session stored in `localStorage`; Bearer token sent with every API request

## Routes

| Path | Access | Screen |
|---|---|---|
| `/login` | Public | Sign in |
| `/register` | Public | Create an account |
| `/` | Signed in | Overview |
| `/thresholds` | Signed in | Threshold rules (Admin can edit; Operator read-only) |
| `/alerts` | Signed in | Alerts (Admin: all; Operator: own) |
| `/submit` | Operator | Submit a reading |
| `/readings` | Operator | My readings |

---

## Run Locally

1. Start the backend with `FRONTEND_URL=http://localhost:5173` in its `.env`. This is the origin CORS allows, and the port this dev server uses.
2. In this folder:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:5173.

To point at a backend that isn't on `http://localhost:8080`, copy `.env.example` to `.env` and set `VITE_API_URL`.

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend, with no trailing slash | `http://localhost:8080` |

Vite reads this at build time, so after changing it on a host, redeploy.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 5173 |
| `npm run build` | Type-check and production build into `dist/` |
| `npm run preview` | Serve the production build on port 5173 |

---

## Deployment (Vercel + Render)

**Frontend on Vercel**

1. Import the repository in Vercel (framework preset: Vite).
2. Under **Settings → Environment Variables**, add `VITE_API_URL` = `https://threshold-management.onrender.com`.
3. Deploy. The included `vercel.json` rewrites every route to `index.html`, so pages like `/login` work on refresh and direct visits.

**Backend on Render**

Set `FRONTEND_URL` to the frontend's public URL (no trailing slash). The backend only accepts browser requests from this origin, so login fails with a CORS error if it doesn't match.

