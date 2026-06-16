const TaskType = Object.freeze({
  FILE_READ: 'FILE_READ',
  FILE_IMPORT: 'FILE_IMPORT',
  FORM_FILL: 'FORM_FILL',
  EMAIL: 'EMAIL'
});

const TaskStatus = Object.freeze({
  PENDING: 'pending',
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILED: 'failed',
  RETRYING: 'retrying',
  CANCELED: 'canceled',
  PAUSED: 'paused'
});

module.exports = { TaskType, TaskStatus };
