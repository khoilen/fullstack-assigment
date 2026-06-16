const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');

module.exports = {
  rootDir,
  port: Number(process.env.PORT || 3000),
  dataDir: process.env.DATA_DIR || path.join(rootDir, 'data'),
  dbFile: process.env.DB_FILE || path.join(rootDir, 'data', 'schedules.json'),
  jobLogFile: process.env.JOB_LOG_FILE || path.join(rootDir, 'data', 'jobs.log'),
  pollIntervalMs: Number(process.env.SCHEDULER_POLL_INTERVAL_MS || 1000),
  defaultMaxRetries: Number(process.env.DEFAULT_MAX_RETRIES || 3),
  defaultTimeoutMs: Number(process.env.DEFAULT_TIMEOUT_MS || 10000),
  emailMode: process.env.EMAIL_MODE || 'log'
};
