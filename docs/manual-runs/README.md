# Manual Runs

This folder contains one manual test script per functional requirement.

Start the API first:

```bash
npm start
```

Then run any case:

```bash
./docs/manual-runs/fr01-create-schedule.sh
./docs/manual-runs/fr03-scheduler-retry.sh
```

Use a custom API URL if needed:

```bash
BASE_URL=http://localhost:4000 ./docs/manual-runs/fr01-create-schedule.sh
```

## Cases

- `fr01-create-schedule.sh`: create a scheduled task and persist it.
- `fr02-push-task.sh`: push a task through the external push endpoint.
- `fr03-scheduler-timing.sh`: create a task due soon and check job timing logs.
- `fr03-scheduler-retry.sh`: create a failing task and check retry logs.
- `fr04-file-read.sh`: run a file read task and inspect metadata.
- `fr05-file-import.sh`: import multiple files and inspect success/failure counts.
- `fr06-form-fill.sh`: fill a JSON template with form data.
- `fr07-email.sh`: run the email task in log mode.
- `fr08-status-api.sh`: list schedules and fetch one schedule by id.
- `fr09-idempotency.sh`: push twice with the same key and verify no duplicate is created.
- `fr10-cancel-pause.sh`: cancel one pending task and pause/resume another.
