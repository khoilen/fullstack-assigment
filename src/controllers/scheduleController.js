class ScheduleController {
  constructor(scheduleService) {
    this.scheduleService = scheduleService;
  }

  create = async ({ body, correlationId }) => {
    const result = this.scheduleService.create(body, correlationId);
    return {
      statusCode: result.duplicate ? 200 : 201,
      body: { data: result.schedule, duplicate: result.duplicate }
    };
  };

  push = async ({ body, correlationId }) => {
    const result = this.scheduleService.create(body, correlationId);
    return {
      statusCode: result.duplicate ? 200 : 202,
      body: { data: result.schedule, duplicate: result.duplicate, queued: true }
    };
  };

  list = async () => {
    return { body: { data: this.scheduleService.list() } };
  };

  detail = async ({ params }) => {
    return { body: { data: this.scheduleService.get(params.id) } };
  };

  cancel = async ({ params, correlationId }) => {
    return { body: { data: this.scheduleService.cancel(params.id, correlationId) } };
  };

  pause = async ({ params, correlationId }) => {
    return { body: { data: this.scheduleService.pause(params.id, correlationId) } };
  };

  resume = async ({ params, correlationId }) => {
    return { body: { data: this.scheduleService.resume(params.id, correlationId) } };
  };
}

module.exports = { ScheduleController };
