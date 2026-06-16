const crypto = require('node:crypto');

function createId(prefix = 'sch') {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
}

function createCorrelationId() {
  return createId('corr');
}

module.exports = { createId, createCorrelationId };
