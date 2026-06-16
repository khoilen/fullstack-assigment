const { AppError } = require('../utils/errors');
const { TaskType } = require('../domain/constants');

function validateCreateSchedule(input) {
  if (!input || typeof input !== 'object') {
    throw new AppError('VALIDATION_ERROR', 'Body is required', 400);
  }

  const type = input.type;
  if (!Object.values(TaskType).includes(type)) {
    throw new AppError('VALIDATION_ERROR', `type must be one of ${Object.values(TaskType).join(', ')}`, 400);
  }

  if (!input.scheduleAt && !input.cronExpr) {
    throw new AppError('VALIDATION_ERROR', 'scheduleAt or cronExpr is required', 400);
  }

  if (input.scheduleAt && Number.isNaN(new Date(input.scheduleAt).getTime())) {
    throw new AppError('VALIDATION_ERROR', 'scheduleAt must be a valid ISO date', 400);
  }

  if (input.cronExpr) validateCron(input.cronExpr);
  validatePayload(type, input.payload);

  return {
    type,
    payload: input.payload,
    scheduleAt: input.scheduleAt,
    cronExpr: input.cronExpr,
    idempotencyKey: input.idempotencyKey,
    maxRetries: input.maxRetries,
    timeoutMs: input.timeoutMs
  };
}

function validatePayload(type, payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('VALIDATION_ERROR', 'payload is required', 400);
  }

  if (type === TaskType.FILE_READ && typeof payload.path !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'FILE_READ payload.path is required', 400);
  }

  if (type === TaskType.FILE_IMPORT) {
    if (!Array.isArray(payload.paths) || payload.paths.some((item) => typeof item !== 'string')) {
      throw new AppError('VALIDATION_ERROR', 'FILE_IMPORT payload.paths must be an array of file paths', 400);
    }
  }

  if (type === TaskType.FORM_FILL) {
    if (!payload.template || typeof payload.template !== 'object' || Array.isArray(payload.template)) {
      throw new AppError('VALIDATION_ERROR', 'FORM_FILL payload.template must be an object', 400);
    }
    if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      throw new AppError('VALIDATION_ERROR', 'FORM_FILL payload.data must be an object', 400);
    }
  }

  if (type === TaskType.EMAIL) {
    if (!Array.isArray(payload.recipients) || payload.recipients.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'EMAIL payload.recipients must be a non-empty array', 400);
    }
    if (payload.recipients.some((email) => typeof email !== 'string' || !email.includes('@'))) {
      throw new AppError('VALIDATION_ERROR', 'EMAIL recipients must be valid email-like strings', 400);
    }
    if (typeof payload.subject !== 'string' || typeof payload.body !== 'string') {
      throw new AppError('VALIDATION_ERROR', 'EMAIL payload.subject and payload.body are required', 400);
    }
  }
}

function validateCron(expr) {
  const parts = String(expr).trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new AppError('VALIDATION_ERROR', 'cronExpr must use 5 fields: minute hour day month weekday', 400);
  }
  for (const part of parts) {
    if (!/^(\*|\*\/\d+|\d+)(,(\d+))*$/.test(part)) {
      throw new AppError('VALIDATION_ERROR', 'cronExpr supports *, */n, numbers and comma-separated numbers', 400);
    }
  }
}

module.exports = { validateCreateSchedule };
