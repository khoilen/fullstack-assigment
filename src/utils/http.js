const { createCorrelationId } = require('./id');
const { toErrorResponse } = require('./errors');

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const { AppError } = require('./errors');
    throw new AppError('INVALID_JSON', 'Request body must be valid JSON', 400);
  }
}

function sendJson(res, statusCode, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    ...headers
  });
  res.end(payload);
}

function getCorrelationId(req) {
  return req.headers['x-correlation-id'] || createCorrelationId();
}

async function handle(handler, req, res, params = {}) {
  const correlationId = getCorrelationId(req);
  try {
    const result = await handler({ req, params, correlationId, body: await readJson(req) });
    if (Object.prototype.hasOwnProperty.call(result, 'raw')) {
      const payload = result.raw;
      res.writeHead(result.statusCode || 200, {
        'content-type': result.contentType || 'text/plain; charset=utf-8',
        'content-length': Buffer.byteLength(payload),
        'x-correlation-id': correlationId
      });
      res.end(payload);
      return;
    }
    sendJson(res, result.statusCode || 200, result.body, { 'x-correlation-id': correlationId });
  } catch (error) {
    const response = toErrorResponse(error, correlationId);
    sendJson(res, response.statusCode, response.body, { 'x-correlation-id': correlationId });
  }
}

module.exports = { handle, sendJson };
