class HealthController {
  constructor(repository) {
    this.repository = repository;
  }

  health = async () => {
    return { body: { status: 'ok', uptimeSeconds: Math.round(process.uptime()) } };
  };

  ready = async () => {
    this.repository.list();
    return { body: { status: 'ready' } };
  };
}

module.exports = { HealthController };
