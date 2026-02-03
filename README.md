# Job Import System

Scalable job feed importer that fetches external XML feeds hourly, normalizes them, queues jobs for background processing, and upserts into MongoDB with detailed import history.

## Repository structure

```
/client   Next.js admin UI
/server   NestJS API + cron + queues + workers
/docs     Architecture notes
```

## Tech stack

- Backend: NestJS + BullMQ + Redis + MongoDB (Mongoose)
- Frontend: Next.js (Admin UI)

### Why NestJS

NestJS provides strong module boundaries, dependency injection, and built-in scheduling, which keeps the cron fetcher, queue layer, and API cleanly separated and microservice-ready.

## Setup

### Prerequisites

- Node.js 18+
- MongoDB
- Redis

### Server

```
cd server
npm install
cp .env.example .env
npm run start:dev
```

Run the worker in a separate terminal:

```
npm run start:worker:dev
```

### Client

```
cd client
npm install
cp .env.local.example .env.local
npm run dev
```

The Admin UI runs at `http://localhost:3000` and expects the API at `http://localhost:4000` by default. If you deploy, set `NEXT_PUBLIC_API_BASE_URL` without a trailing slash.

## Environment variables

Server (`server/.env`):

- `REDIS_HOST` - Redis host
- `REDIS_PORT` - Redis port
- `REDIS_USERNAME` - Redis username (defaults to `default`)
- `REDIS_PASSWORD` - Redis password
- `REDIS_TLS` - set to `true` for Redis Cloud / TLS endpoints
- `MONGO_URI` - MongoDB connection string
- `CLIENT_URL` - CORS allowlist, supports multiple origins separated by commas

Client (`client/.env.local`):

- `NEXT_PUBLIC_API_BASE_URL` - base URL for the API (no trailing slash)

## Running the system

- API (cron + HTTP): `npm run start:dev`
- Worker (queue processing): `npm run start:worker:dev`
- Admin UI: `npm run dev`

## How cron & queues work

- A cron job runs every hour and fetches all configured feeds.
- XML is parsed, normalized, and stored (raw feed optional).
- Normalized jobs are pushed into a BullMQ queue in configurable batches.
- Workers validate payloads and perform MongoDB upserts with unique indexes.
- Import history is tracked in `import_logs`, including failure reasons.

### Admin API

- `GET /api/import-logs` supports pagination and filters: `page`, `limit`, `fileName`, `from`, `to`, `status`.
- `POST /api/import-logs/run` triggers an import immediately (for testing).

## Assumptions

- Feed items contain a stable identifier (`guid` or `link`). If missing, a hash fallback is used.
- Duplicate items inside a single feed run are rare; queue job IDs prevent double enqueueing per import.
- Raw feed storage can be disabled if storage pressure becomes a concern.

## Scaling notes

- Run multiple worker processes with higher `QUEUE_CONCURRENCY` for throughput.
- MongoDB unique index on `{ source, externalId }` guarantees idempotency.
- BullMQ/Redis decouples fetch from processing, enabling horizontal scaling.
- The system is microservice-ready: the fetcher, worker, and API can be separated.

## Docker (optional)

A minimal `docker-compose.yml` is included for Redis + MongoDB (development).

```
docker compose up -d
```

Then set:

```
MONGO_URI=mongodb://localhost:27017/job-import
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_TLS=false
```

## Deployment notes (quick)

- API/worker can run as separate processes or services.
- Set `CLIENT_URL` to your frontend domain(s), comma-separated.
- For Redis Cloud, set `REDIS_TLS=true` and use the TLS port.
- Vercel env: `NEXT_PUBLIC_API_BASE_URL=https://<your-backend-domain>`

## Documentation

See `docs/architecture.md` for system diagram, queue rationale, and scaling strategy.
