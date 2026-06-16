const config = require('./config');
const logger = require('./utils/logger');
const { createApp } = require('./app');

const { server, scheduler } = createApp();

server.listen(config.port, () => {
  scheduler.start();
  logger.info('server.started', { port: config.port });
});

function shutdown() {
  scheduler.stop();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
