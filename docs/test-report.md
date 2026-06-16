# Test report

## How to run

```bash
npm test
npm run smoke
```

## Test coverage

- Unit: `FORM_FILL` template replacement.
- Integration: create a scheduled task and store it in the DB.
- Integration: idempotent push does not create duplicates.
- Integration: scheduler executes a due `FILE_READ` task and stores the result.
- Integration: cancel a pending task.
- Smoke: health check, push `FILE_IMPORT`, run scheduler tick, and verify `success` status.

## Latest result

Run date: 2026-06-16.

```text
npm test

1..5
# tests 5
# suites 0
# pass 5
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 119.789375

npm run smoke

SMOKE PASS {
  "status": "success",
  "result": {
    "success": 2,
    "failed": 0
  }
}
```
