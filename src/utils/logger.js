const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

function ensureLogDir() {
  fs.mkdirSync(path.dirname(config.jobLogFile), { recursive: true });
}

function write(level, message, meta = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...meta
  };
  const line = JSON.stringify(entry);
  console.log(line);
  ensureLogDir();
  fs.appendFileSync(config.jobLogFile, `${line}\n`);
}

module.exports = {
  info: (message, meta) => write('info', message, meta),
  warn: (message, meta) => write('warn', message, meta),
  error: (message, meta) => write('error', message, meta)
};
