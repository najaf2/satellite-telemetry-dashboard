# Satellite Telemetry Dashboard

FastAPI backend + React/TypeScript/MUI dashboard for satellite telemetry. You can filter entries, add new ones and delete them.

## Running it

Easiest is docker:

```bash
docker compose up --build
```

Dashboard: http://localhost:8080
API docs: http://localhost:8000/docs

Or run them separately (needs Python 3.11+ and Node 20.19+):

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend
npm install
npm run dev
```

Env vars (defaults are fine for local dev):
- `CORS_ORIGINS` - backend, comma separated, default `http://localhost:5173`
- `VITE_API_URL` - frontend, default `http://localhost:8000`. Baked in at build time

## API

- `GET /telemetry` - returns `{ items, total }`. Query params: `satelliteId`, `status`, `sortBy`, `order`, `limit` (default 10), `offset`
- `POST /telemetry`
- `GET /telemetry/{id}`
- `DELETE /telemetry/{id}`
- `GET /health`

## Tests

```bash
cd backend && pytest
```

## TODO

- frontend tests
- sortable columns
- screenshot
- deploy somewhere?
