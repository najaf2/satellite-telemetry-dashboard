# Satellite Telemetry Dashboard

A FastAPI backend and a React + TypeScript + Material UI dashboard for browsing satellite telemetry. You can filter and sort it, add new readings and delete old ones.

**Live demo:** https://satellite-telemetry-dashboard-1.onrender.com (API docs at https://satellite-telemetry-dashboard-2jji.onrender.com/docs). It's on Render's free tier, so if nobody has opened it in a while the first load takes up to a minute. More on that under [Deployment](#deployment).

![Dashboard](docs/screenshot.png)

## Approach

### Backend

I went with FastAPI mostly because request validation comes straight from the type hints, and you get interactive docs at `/docs` without doing anything extra.

Data lives in a plain Python list in memory (the task said that was fine), so it lasts as long as the process does and resets on restart. `backend/app/storage.py` is the only code that touches that list. That was deliberate: if this needed a real database, that's the one file I'd rewrite. There's a rough plan for SQLite [further down](#using-sqlite-instead). Validation rules are all in `backend/app/schemas.py`.

`GET /telemetry` returns every matching entry by default, because that's what the spec asked for. Paging is opt-in with `limit` and `offset`, and the dashboard always uses it. Filtering, sorting and paging all happen on the server. If the browser did the sorting it would only be sorting the page it had, and the order would be wrong as soon as there was more than one page.

### Frontend

React and TypeScript, with Material UI for the components. The structure is fairly flat:

- `useTelemetry.ts` is the one hook that holds all the telemetry state
- `api.ts` is the only file that talks to the backend
- the components render what they're given and report clicks back up

The add form checks its input with the same rules as the backend so you see mistakes before submitting. The backend still validates everything itself.

### Extras

Beyond the core requirements: pagination, API tests and a Docker setup on the backend. On the frontend, column sorting, error states (including the backend being down), tests, and loading indicators.

## Assumptions

- Altitude is in km and velocity in km/s.
- Health status is `healthy`, `warning` or `critical`. The task only gave "healthy" and "critical" as examples, and a middle level seemed worth having.
- Timestamps have to be ISO 8601 strings like `2025-01-01T12:00:00Z`, and Unix numbers are rejected. Everything is stored in UTC and shown in the viewer's local time. If a timestamp comes in without a timezone, it's treated as UTC.
- The Satellite ID filter is a search, not an exact match, so `sat-00` and `001` both find `SAT-001`.
- The server assigns ids (1, 2, 3, ...).
- Returning everything by default is fine at this size. With years of telemetry I'd make a single page the default instead.
- It starts with 50 made-up readings from 5 satellites so there's something to look at.

## How to run

Docker is the quickest way, since it brings up both parts:

```bash
docker compose up --build
```

The dashboard is then at http://localhost:8080 and the API docs at http://localhost:8000/docs.

Without Docker you'll need Python 3.11+, Node 20.19+ and two terminals:

```bash
# Terminal 1: the API on http://localhost:8000
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
# Terminal 2: the dashboard on http://localhost:5173
cd frontend
npm install
npm run dev
```

There are two environment variables, and the defaults work for local development:
- `CORS_ORIGINS` (backend) is where the dashboard is served from. Defaults to `http://localhost:5173`.
- `VITE_API_URL` (frontend) is where the API is. Defaults to `http://localhost:8000`. Vite bakes it in at build time, so changing it means rebuilding.

## Deployment

Both parts are on Render's free plan and redeploy whenever `main` is pushed.

- **Backend:** a Web Service built from `backend/Dockerfile` (root directory `backend`), with `PORT=8000` and `CORS_ORIGINS` set to the dashboard's URL.
- **Frontend:** a Static Site with root directory `frontend`, build command `npm ci && npm run build` and publish directory `dist`. It needs `VITE_API_URL` pointing at the API, plus `NODE_VERSION=24`.

The catch with the free plan is that the backend goes to sleep after 15 minutes without traffic. The next request wakes it up, which takes about a minute, and the dashboard shows a spinner with a message while that happens. Waking up is a fresh start, so the data also goes back to the 50 demo readings.

## How to test

```bash
cd backend && pytest      # 36 API tests (activate the venv from above first)
cd frontend && npm test   # 28 tests, the API is mocked so the backend doesn't need to be running
```

To check it by hand:
1. Open the dashboard. The demo data should be there, newest first.
2. Type `sat-00` into Satellite ID, then try `001`. Pick a health status, then click "Clear filters".
3. Click the column headers to sort, and use the page controls at the bottom.
4. Open "Add entry" and submit it empty to see the validation messages. Then fill it in properly and add it.
5. Delete a row. You'll be asked to confirm first.
6. Stop the backend and click "Refresh". You should get an error with a "Retry" button. Start the backend again and click "Retry".
7. In the API docs at `/docs`, try `POST /telemetry` with `"timestamp": 1735732800`. You'll get a 422.

## API

- `GET /telemetry`: list entries. Optional: `satelliteId`, `status`, `sortBy`, `order`, `limit`, `offset`.
- `POST /telemetry`: add an entry. Returns 201 with the new entry.
- `GET /telemetry/{id}`: get one entry. 404 if it doesn't exist.
- `DELETE /telemetry/{id}`: delete one entry. 204, or 404 if it doesn't exist.
- `GET /health`: health check.

`GET /telemetry` always returns a plain JSON list. Leave out `limit` and you get every match. Pass `limit` (and optionally `offset`) and you get one page. Either way, the `X-Total-Count` header holds the number of matches across all pages. Putting the total there keeps the body a plain list and still lets the dashboard show "1–10 of 50".

## Using SQLite instead

All the storage code is in `backend/app/storage.py`, so moving to SQLite would only change that file. Python ships with `sqlite3`, so it wouldn't add a dependency either. Roughly:

1. Create a `telemetry` table on startup, with indexes on `satellite_id`, `status` and `timestamp` since those get filtered and sorted on.
2. Rewrite the four functions as SQL:
   - `list_telemetry`: `SELECT ... WHERE ... ORDER BY ... LIMIT ... OFFSET`, plus a `SELECT COUNT(*)` for the total.
   - `get_telemetry`: `SELECT * FROM telemetry WHERE id = ?`
   - `add_telemetry`: `INSERT ...`, then `cursor.lastrowid` is the new id.
   - `delete_telemetry`: `DELETE ... WHERE id = ?`, then check `cursor.rowcount`.
3. Pass every value as a `?` or `:name` placeholder so user input never ends up in the SQL itself. The sort column can't be a placeholder, so it's picked from the fixed `SORT_FIELDS` list.
4. Read the database file's path from an environment variable. The tests can point it at a temp file so each one starts empty.
5. Drop the lock. SQLite handles writes from several threads on its own.

Routes, schemas and the frontend wouldn't change at all. If this ever had to run on more than one server, I'd do the same thing with Postgres instead.
