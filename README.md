# Threshold Alerts: frontend

React + TypeScript + Vite frontend for the
[Threshold_Alert_Backend](https://github.com/Harishvibes/Threshold_Alert_Backend) Spring Boot API.

## What it does

| Role | Screens |
|---|---|
| Admin | Overview, create / edit / deactivate / reactivate threshold rules, all alerts (filter by type and metric) |
| Operator | Overview, submit a reading (live range gauge, instant result), my readings, my alerts (filter by type), read-only rules |

Sign in, register (Operator by default; Admin needs the backend's `ADMIN_REGISTRATION_KEY`),
and automatic token refresh are all handled. Access tokens expire after 15 minutes by default;
the app renews them with the refresh token and retries the request.

## Run it

1. Start the backend with `FRONTEND_URL=http://localhost:5173` in its `.env`
   (this is the origin CORS allows, and the port this dev server uses).
2. In this folder:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:5173.

To point at a backend that isn't on `http://localhost:8080`, copy `.env.example` to `.env`
and set `VITE_API_URL`. For a deployed frontend, set the backend's `FRONTEND_URL` to the
frontend's public URL.

## Scripts

- `npm run dev`: dev server on port 5173
- `npm run build`: type-check and production build into `dist/`
- `npm run preview`: serve the production build on port 5173

## Layout

```
src/
  api.ts          fetch client: envelope unwrapping, Bearer header, 401 -> refresh -> retry
  auth.tsx        session context (localStorage)
  types.ts        mirrors the backend DTOs
  components/     Gauge (range band + reading marker), layout, shared UI
  pages/          one file per screen
  styles.css      all styling
```
