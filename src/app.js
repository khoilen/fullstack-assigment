const http = require('node:http');
const config = require('./config');
const { ScheduleRepository } = require('./repositories/scheduleRepository');
const { ScheduleService } = require('./services/scheduleService');
const { ScheduleController } = require('./controllers/scheduleController');
const { HealthController } = require('./controllers/healthController');
const { DocsController } = require('./controllers/docsController');
const { Router } = require('./routes/router');
const { SchedulerEngine } = require('./scheduler/schedulerEngine');

function createApp(options = {}) {
  const repository = options.repository || new ScheduleRepository(options.dbFile);
  const scheduleService = new ScheduleService(repository);
  const scheduleController = new ScheduleController(scheduleService);
  const healthController = new HealthController(repository);
  const docsController = new DocsController();
  const router = new Router();

  router.add('POST', '/api/schedules', scheduleController.create);
  router.add('POST', '/api/schedules/push', scheduleController.push);
  router.add('GET', '/api/schedules', scheduleController.list);
  router.add('GET', '/api/schedules/:id', scheduleController.detail);
  router.add('PATCH', '/api/schedules/:id/cancel', scheduleController.cancel);
  router.add('PATCH', '/api/schedules/:id/pause', scheduleController.pause);
  router.add('PATCH', '/api/schedules/:id/resume', scheduleController.resume);
  router.add('GET', '/health', healthController.health);
  router.add('GET', '/ready', healthController.ready);
  router.add('GET', '/openapi.yaml', docsController.openApi);
  router.add('GET', '/docs', docsController.swaggerUi);

  const server = http.createServer(router.handler());
  const scheduler = new SchedulerEngine(scheduleService, options.pollIntervalMs || config.pollIntervalMs);

  return { server, scheduler, repository, scheduleService };
}

module.exports = { createApp };
