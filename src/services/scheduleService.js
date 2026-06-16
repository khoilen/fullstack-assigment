const config = require('../config');
const { TaskStatus } = require('../domain/constants');
const { AppError } = require('../utils/errors');
const { createId } = require('../utils/id');
const logger = require('../utils/logger');
const { validateCreateSchedule } = require('../validators/scheduleValidator');
const { nextRunFromCron } = require('./cronService');
const { runTask } = require('./taskHandlers');

class ScheduleService {
  constructor(repository) {
    this.repository = repository;
    this.runningIds = new Set();
  }

  create(input, correlationId) {
    const data = validateCreateSchedule(input);
    const existing = this.repository.findByIdempotencyKey(data.idempotencyKey);
    if (existing) return { schedule: existing, duplicate: true };

    const now = new Date().toISOString();
    const nextRunAt = data.scheduleAt || nextRunFromCron(data.cronExpr);
    const schedule = {
      id: createId('sch'),
      type: data.type,
      payload: data.payload,
      scheduleAt: data.scheduleAt || null,
      cronExpr: data.cronExpr || null,
      nextRunAt,
      idempotencyKey: data.idempotencyKey || null,
      status: TaskStatus.PENDING,
      attempts: 0,
      maxRetries: Number.isInteger(data.maxRetries) ? data.maxRetries : config.defaultMaxRetries,
      timeoutMs: Number.isInteger(data.timeoutMs) ? data.timeoutMs : config.defaultTimeoutMs,
      result: null,
      error: null,
      runHistory: [],
      createdAt: now,
      updatedAt: now
    };
    logger.info('schedule.created', { scheduleId: schedule.id, correlationId });
    return { schedule: this.repository.create(schedule), duplicate: false };
  }

  list() {
    return this.repository.list();
  }

  get(id) {
    const schedule = this.repository.findById(id);
    if (!schedule) throw new AppError('NOT_FOUND', 'Schedule not found', 404);
    return schedule;
  }

  cancel(id, correlationId) {
    const schedule = this.get(id);
    if (![TaskStatus.PENDING, TaskStatus.RETRYING, TaskStatus.PAUSED].includes(schedule.status)) {
      throw new AppError('INVALID_STATE', 'Only pending, retrying or paused schedules can be canceled', 409);
    }
    logger.info('schedule.canceled', { scheduleId: id, correlationId });
    return this.repository.update(id, { status: TaskStatus.CANCELED });
  }

  pause(id, correlationId) {
    const schedule = this.get(id);
    if (![TaskStatus.PENDING, TaskStatus.RETRYING].includes(schedule.status)) {
      throw new AppError('INVALID_STATE', 'Only pending or retrying schedules can be paused', 409);
    }
    logger.info('schedule.paused', { scheduleId: id, correlationId });
    return this.repository.update(id, { status: TaskStatus.PAUSED });
  }

  resume(id, correlationId) {
    const schedule = this.get(id);
    if (schedule.status !== TaskStatus.PAUSED) {
      throw new AppError('INVALID_STATE', 'Only paused schedules can be resumed', 409);
    }
    logger.info('schedule.resumed', { scheduleId: id, correlationId });
    return this.repository.update(id, { status: TaskStatus.PENDING });
  }

  due(now = new Date()) {
    return this.repository.due(now);
  }

  async execute(schedule, correlationId) {
    if (this.runningIds.has(schedule.id)) return;
    this.runningIds.add(schedule.id);
    const startedAt = new Date().toISOString();
    const attempt = schedule.attempts + 1;
    this.repository.update(schedule.id, {
      status: TaskStatus.RUNNING,
      attempts: attempt,
      error: null
    });
    logger.info('job.started', { scheduleId: schedule.id, attempt, scheduledFor: schedule.nextRunAt, startedAt, correlationId });

    try {
      const result = await withTimeout(runTask(schedule, { correlationId }), schedule.timeoutMs);
      const finishedAt = new Date().toISOString();
      this.repository.updateWith(schedule.id, (current) => {
        const next = {
          ...current,
          status: TaskStatus.SUCCESS,
          result,
          error: null,
          runHistory: [...current.runHistory, { attempt, status: TaskStatus.SUCCESS, scheduledFor: schedule.nextRunAt, startedAt, finishedAt }]
        };
        if (current.cronExpr) {
          next.status = TaskStatus.PENDING;
          next.nextRunAt = nextRunFromCron(current.cronExpr, new Date());
        }
        return next;
      });
      logger.info('job.success', { scheduleId: schedule.id, attempt, finishedAt, correlationId });
    } catch (error) {
      const finishedAt = new Date().toISOString();
      const canRetry = attempt <= schedule.maxRetries;
      const retryAt = new Date(Date.now() + Math.min(60000, 1000 * 2 ** Math.max(attempt - 1, 0))).toISOString();
      this.repository.updateWith(schedule.id, (current) => ({
        ...current,
        status: canRetry ? TaskStatus.RETRYING : TaskStatus.FAILED,
        nextRunAt: canRetry ? retryAt : current.nextRunAt,
        error: { message: error.message },
        runHistory: [...current.runHistory, { attempt, status: canRetry ? TaskStatus.RETRYING : TaskStatus.FAILED, scheduledFor: schedule.nextRunAt, startedAt, finishedAt, error: error.message }]
      }));
      logger.error('job.failed', { scheduleId: schedule.id, attempt, retryAt: canRetry ? retryAt : null, correlationId, error: error.message });
    } finally {
      this.runningIds.delete(schedule.id);
    }
  }
}

function withTimeout(promise, timeoutMs) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Task timed out after ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

module.exports = { ScheduleService };
