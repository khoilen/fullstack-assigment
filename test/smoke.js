const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'schedule-smoke-'));
  const { server, scheduler } = createApp({ dbFile: path.join(dir, 'db.json'), pollIntervalMs: 50 });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);

    const create = await fetch(`${baseUrl}/api/schedules/push`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'smoke-run' },
      body: JSON.stringify({
        type: 'FILE_IMPORT',
        idempotencyKey: 'smoke-import',
        scheduleAt: new Date(Date.now() - 500).toISOString(),
        payload: { paths: ['examples/import-a.csv', 'examples/import-b.json'] }
      })
    });
    assert.equal(create.status, 202);
    const body = await create.json();
    await scheduler.tick();

    const detail = await fetch(`${baseUrl}/api/schedules/${body.data.id}`);
    const result = await detail.json();
    assert.equal(result.data.status, 'success');
    assert.equal(result.data.result.success, 2);
    console.log('SMOKE PASS', JSON.stringify({ id: result.data.id, status: result.data.status, result: result.data.result }));
  } finally {
    scheduler.stop();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error('SMOKE FAIL', error);
  process.exit(1);
});
