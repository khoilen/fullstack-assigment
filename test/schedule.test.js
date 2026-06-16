const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/app');
const { fillTemplate } = require('../src/services/taskHandlers');

function tempDb() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'schedule-test-'));
  return path.join(dir, 'db.json');
}

async function startServer() {
  const app = createApp({ dbFile: tempDb(), pollIntervalMs: 50 });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const port = app.server.address().port;
  return {
    ...app,
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => app.server.close(resolve))
  };
}

test('fillTemplate replaces nested placeholders', () => {
  const output = fillTemplate(
    { title: 'Hello {{ user.name }}', items: ['{{ item }}'] },
    { user: { name: 'Alice' }, item: 'Book' }
  );
  assert.deepEqual(output, { title: 'Hello Alice', items: ['Book'] });
});

test('create schedule validates and stores a task', async () => {
  const app = await startServer();
  try {
    const response = await fetch(`${app.baseUrl}/api/schedules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-correlation-id': 'test-create' },
      body: JSON.stringify({
        type: 'FORM_FILL',
        scheduleAt: new Date(Date.now() + 60000).toISOString(),
        payload: { template: { message: 'Hi {{name}}' }, data: { name: 'Alice' } }
      })
    });

    assert.equal(response.status, 201);
    const body = await response.json();
    assert.equal(body.data.status, 'pending');
    assert.equal(body.data.type, 'FORM_FILL');
  } finally {
    await app.close();
  }
});

test('push endpoint is idempotent by key', async () => {
  const app = await startServer();
  const payload = {
    type: 'EMAIL',
    idempotencyKey: 'email-once',
    scheduleAt: new Date(Date.now() + 60000).toISOString(),
    payload: { recipients: ['ops@example.com'], subject: 'Report', body: 'Done' }
  };

  try {
    const first = await fetch(`${app.baseUrl}/api/schedules/push`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const second = await fetch(`${app.baseUrl}/api/schedules/push`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const firstBody = await first.json();
    const secondBody = await second.json();
    assert.equal(first.status, 202);
    assert.equal(second.status, 200);
    assert.equal(secondBody.duplicate, true);
    assert.equal(firstBody.data.id, secondBody.data.id);
  } finally {
    await app.close();
  }
});

test('scheduler executes due file read task once', async () => {
  const app = await startServer();
  try {
    const response = await fetch(`${app.baseUrl}/api/schedules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'FILE_READ',
        scheduleAt: new Date(Date.now() - 1000).toISOString(),
        payload: { path: 'examples/sample.txt' }
      })
    });
    const created = await response.json();

    await app.scheduler.tick();
    const detail = await fetch(`${app.baseUrl}/api/schedules/${created.data.id}`);
    const body = await detail.json();
    assert.equal(body.data.status, 'success');
    assert.equal(body.data.result.lineCount, 2);
    assert.equal(body.data.runHistory.length, 1);
  } finally {
    await app.close();
  }
});

test('cancel updates pending task status', async () => {
  const app = await startServer();
  try {
    const response = await fetch(`${app.baseUrl}/api/schedules`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type: 'FORM_FILL',
        scheduleAt: new Date(Date.now() + 60000).toISOString(),
        payload: { template: { message: 'Hi {{name}}' }, data: { name: 'Alice' } }
      })
    });
    const created = await response.json();
    const canceled = await fetch(`${app.baseUrl}/api/schedules/${created.data.id}/cancel`, { method: 'PATCH' });
    const body = await canceled.json();
    assert.equal(canceled.status, 200);
    assert.equal(body.data.status, 'canceled');
  } finally {
    await app.close();
  }
});
