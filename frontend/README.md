# AI1 Travel Planner — frontend

Next.js (App Router) + TypeScript + Tailwind v4. The app is frontend-only: every
place, offer and itinerary arrives from the FastAPI service, which lives in
[`../backend`](../backend).

## Run

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:3000.

## Backend

The API base URL comes from `NEXT_PUBLIC_API_BASE_URL` (default
`http://localhost:8000`). Stays and transport offers are read from
`GET /api/budget/deals`; see [`backend/README.md`](../backend/README.md) for the
Travelpayouts token setup.

## Demo auth

Local UI-only sign-in is described in [DEMO_AUTH.md](DEMO_AUTH.md). It is not
real authentication and must not be enabled outside development.
