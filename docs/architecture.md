# Short architecture

## Goal

The system receives scheduled tasks from the internal API or an external push endpoint, persists them, runs them at the correct time, retries failures, logs actual run times, and prevents duplicate execution using `idempotencyKey` plus an in-memory lock for currently running jobs.

## Layer

- `routes`: map HTTP methods and paths to controllers.
- `controllers`: normalize HTTP requests and responses.
- `services`: handle task creation, idempotency, cancel/pause/resume, retry, timeout, and cron next-run logic.
- `repositories`: store and query schedules in the JSON database.
- `scheduler`: poll due tasks on an interval and execute them through the service layer.
- `validators`: validate payloads by task type.
- `taskHandlers`: process `FILE_READ`, `FILE_IMPORT`, `FORM_FILL`, and `EMAIL`.

## Processing flow

1. The client calls `POST /api/schedules` or `POST /api/schedules/push`.
2. The controller passes the request body and `correlationId` to the service.
3. The service validates the payload, checks `idempotencyKey`, calculates `nextRunAt`, and stores the task as `pending`.
4. The scheduler polls the repository for due `pending/retrying` tasks.
5. The service marks the task as `running` and executes the handler with a timeout.
6. On success, the service stores the result and marks the task as `success`. For cron tasks, it calculates a new `nextRunAt` and returns the task to `pending`.
7. On failure, the service stores the error and marks the task as `retrying`; after retries are exhausted, it marks the task as `failed`.

## Storage and observability

- Database: `data/schedules.json`.
- Job/request log: `data/jobs.log`.
- Logs are JSON lines containing `correlationId`, `scheduleId`, `attempt`, `scheduledFor`, `startedAt`, and `finishedAt`.

## Intentional limits

This assignment version uses a JSON file database and a log-based email adapter so it can run immediately in local and Docker environments. For production, the repository can be replaced with PostgreSQL and the scheduler can be replaced with a queue/distributed-lock design without changing controller contracts.
