# Architecture

## High-level flow

```
+------------------+      +----------------+      +-------------------+
| External XML     | ---> | Feed Fetcher   | ---> | Raw Feeds (Mongo) |
| feeds (cron)     |      | (NestJS cron)  |      +-------------------+
+------------------+              |
                                  v
                          +----------------+
                          | BullMQ Queue   |
                          +----------------+
                                  |
                                  v
                          +----------------+
                          | Workers        |
                          | (BullMQ)       |
                          +----------------+
                                  |
                                  v
                          +----------------+
                          | Jobs (Mongo)   |
                          +----------------+
                                  |
                                  v
                          +-------------------+
                          | Import Logs       |
                          +-------------------+
                                  |
                                  v
                          +-------------------+
                          | Admin UI (Next)   |
                          +-------------------+
```

## Why NestJS + BullMQ

- NestJS keeps controllers, services, queues, and models isolated and testable.
- BullMQ provides reliable background processing with retries and backoff.
- Redis allows horizontal scaling of workers without duplicated work.

## MongoDB upsert strategy

- Jobs use a compound unique index: `{ source, externalId }`.
- Worker upserts by that key to ensure idempotency and prevent duplicates.
- Updates are applied on every import so the latest feed data wins.

## Failure handling

- Each job has retry attempts with exponential backoff.
- Final failures are recorded in `import_logs.failedReasons`.
- Invalid payloads are discarded immediately to avoid retry storms.

## Scaling strategy (1M+ records)

- Separate services: fetcher API, worker pool, and admin API can be split.
- Increase worker count and concurrency to scale ingestion throughput.
- Keep imports asynchronous and rely on queue backpressure.
- Use MongoDB indexes and lean reads for admin pagination.
- Store raw feeds optionally to reduce storage pressure when not needed.

## Microservice-ready design

- Fetcher: cron + normalization service
- Worker: queue processor only
- Admin: read-only API for logs

This separation allows independent scaling and deployment of each component.
