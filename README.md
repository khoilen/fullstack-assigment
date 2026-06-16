# Schedule Task Application

REST API application for creating, pushing, and running one-time or recurring scheduled tasks. The source uses the Node.js standard library, stores JSON data in `data/schedules.json`, and writes job logs to `data/jobs.log`.

## Run locally

```bash
npm start
```

The API runs at `http://localhost:3000` by default.

## Run tests

```bash
npm test
npm run smoke
```

## Run with Docker

```bash
docker compose up --build
```

## Main API

- `POST /api/schedules`: create a scheduled task.
- `POST /api/schedules/push`: endpoint for external systems to push tasks, with `idempotencyKey` support.
- `GET /api/schedules`: list tasks.
- `GET /api/schedules/:id`: get task details.
- `PATCH /api/schedules/:id/cancel`: cancel a task that has not run yet.
- `PATCH /api/schedules/:id/pause`: pause a task that has not run yet.
- `PATCH /api/schedules/:id/resume`: resume a paused task.
- `GET /health`: health check.
- `GET /ready`: readiness check.
- `GET /docs`: Swagger UI.
- `GET /openapi.yaml`: raw OpenAPI document.

OpenAPI: [docs/openapi.yaml](docs/openapi.yaml)  
Swagger UI: `http://localhost:3000/docs`  
Curl collection: [docs/curl-collection.sh](docs/curl-collection.sh)  
Manual runs by FR: [docs/manual-runs](docs/manual-runs)  
Architecture: [docs/architecture.md](docs/architecture.md)  
Test report: [docs/test-report.md](docs/test-report.md)

## Create task example

```bash
curl -s http://localhost:3000/api/schedules \
  -H 'content-type: application/json' \
  -H 'x-correlation-id: demo-create' \
  -d '{
    "type": "FORM_FILL",
    "scheduleAt": "2026-06-16T10:00:00.000Z",
    "payload": {
      "template": { "message": "Hello {{name}}" },
      "data": { "name": "Alice" }
    }
  }'
```

## Task types

- `FILE_READ`: payload `{ "path": "examples/sample.txt" }`
- `FILE_IMPORT`: payload `{ "paths": ["examples/import-a.csv", "examples/import-b.json"] }`
- `FORM_FILL`: payload `{ "template": { "message": "Hi {{name}}" }, "data": { "name": "Alice" } }`
- `EMAIL`: payload `{ "recipients": ["ops@example.com"], "subject": "Report", "body": "Done" }`

## Implementation notes

- Status: `pending`, `running`, `success`, `failed`, `retrying`, `canceled`, `paused`.
- Default retry count: `DEFAULT_MAX_RETRIES=3`.
- Default timeout: `DEFAULT_TIMEOUT_MS=10000`.
- Each request/job receives or generates a `correlationId`, returns it in the `x-correlation-id` header, and writes JSON logs.
- Cron supports 5 fields using `*`, `*/n`, numbers, or comma-separated number lists.
