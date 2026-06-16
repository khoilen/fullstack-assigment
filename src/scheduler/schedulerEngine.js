const { createCorrelationId } = require('../utils/id');
const logger = require('../utils/logger');

class SchedulerEngine {
  constructor(scheduleService, pollIntervalMs) {
    this.scheduleService = scheduleService;
    this.pollIntervalMs = pollIntervalMs;
    this.timer = null;
    this.stopped = true;
  }

  start() {
    if (this.timer) return;
    this.stopped = false;
    this.timer = setInterval(() => this.tick(), this.pollIntervalMs);
    this.timer.unref();
    logger.info('scheduler.started', { pollIntervalMs: this.pollIntervalMs });
  }

  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    this.stopped = true;
    logger.info('scheduler.stopped');
  }

  async tick() {
    const due = this.scheduleService.due(new Date());
    await Promise.all(due.map((schedule) => this.scheduleService.execute(schedule, createCorrelationId())));
  }
}

module.exports = { SchedulerEngine };
