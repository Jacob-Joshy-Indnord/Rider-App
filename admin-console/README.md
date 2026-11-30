# Dispatcher admin console

Web console for shuttle dispatchers: sign-in, the all-trips dashboard (today's
departures), cancel-departure confirmation, and a read-only departure manifest.
Only users with the `dispatcher` role can use it.

Stack: Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Vitest + React Testing Library.

## Running

```bash
npm install
cp .env.example .env.local   # set CONSOLE_API_BASE_URL, or CONSOLE_API_MODE=mock
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `CONSOLE_API_BASE_URL` | Dispatcher backend base URL. |
| `CONSOLE_API_MODE=mock` | Use in-memory fixtures instead (local dev/demos). Sign in as `dispatcher@indnord.example` / `dispatch`; `rider@indnord.example` / `ride` is rejected with access denied. |
| `CONSOLE_TIME_ZONE` | IANA zone for displayed times (defaults to the server's zone). |

## Pages

| Path | Page |
| --- | --- |
| `/sign-in` | Dispatcher sign-in. Non-dispatchers get an access-denied message and no session. |
| `/dashboard` | Today's departures: route, time, seats booked / seat count, waitlist, status. Cancel opens the confirmation dialog (scheduled departures only); Manifest opens the manifest. |
| `/departures/[id]/manifest` | Read-only manifest: confirmed riders (name only) grouped by boarding stop, each Confirmed, Boarded or No-show. |

Every page except sign-in requires a session (`src/middleware.ts`); unauthenticated
visitors are redirected to `/sign-in?next=…`. A backend 401/403 ends the session via `/session/end`.

## Backend contract

The console calls only dispatcher-role operations (`src/lib/api/http.ts`), with
the session token as a bearer token:

| Operation | Request |
| --- | --- |
| Sign in | `POST /dispatcher/sessions` `{ email, password }` → `{ token, user: { roles } }` |
| All trips (today) | `GET /dispatcher/departures` |
| Departure | `GET /dispatcher/departures/{id}` |
| Cancel departure | `POST /dispatcher/departures/{id}/cancel` → `{ cancelledBookings, ridersNotified }` |
| Manifest (read) | `GET /dispatcher/departures/{id}/manifest` |

Payload shapes are in `src/lib/api/types.ts`.

## Checks

```bash
npm test          # Vitest
npm run typecheck
npm run build
```
