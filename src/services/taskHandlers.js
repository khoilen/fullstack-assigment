const fs = require('node:fs/promises');
const path = require('node:path');
const config = require('../config');
const { TaskType } = require('../domain/constants');

async function runTask(schedule, context) {
  if (schedule.type === TaskType.FILE_READ) return readFileTask(schedule.payload);
  if (schedule.type === TaskType.FILE_IMPORT) return importFilesTask(schedule.payload);
  if (schedule.type === TaskType.FORM_FILL) return formFillTask(schedule.payload);
  if (schedule.type === TaskType.EMAIL) return emailTask(schedule.payload, context);
  throw new Error(`Unsupported task type ${schedule.type}`);
}

async function readFileTask(payload) {
  const filePath = resolveInputPath(payload.path);
  const stat = await fs.stat(filePath);
  const content = await fs.readFile(filePath, 'utf8');
  return {
    file: filePath,
    sizeBytes: stat.size,
    lineCount: content.split(/\r?\n/).filter(Boolean).length,
    preview: content.slice(0, 200)
  };
}

async function importFilesTask(payload) {
  const files = [];
  let success = 0;
  let failed = 0;

  for (const inputPath of payload.paths) {
    const filePath = resolveInputPath(inputPath);
    try {
      const content = await fs.readFile(filePath, 'utf8');
      const ext = path.extname(filePath).toLowerCase();
      const parsed = parseContent(ext, content);
      success += 1;
      files.push({ file: filePath, status: 'success', records: parsed.records, format: parsed.format });
    } catch (error) {
      failed += 1;
      files.push({ file: filePath, status: 'failed', message: error.message });
    }
  }

  return { success, failed, files };
}

function parseContent(ext, content) {
  if (ext === '.json') {
    const value = JSON.parse(content);
    return { format: 'json', records: Array.isArray(value) ? value.length : 1 };
  }
  if (ext === '.csv') {
    const rows = content.split(/\r?\n/).filter(Boolean);
    return { format: 'csv', records: Math.max(rows.length - 1, 0) };
  }
  return { format: 'text', records: content.trim() ? 1 : 0 };
}

function formFillTask(payload) {
  const output = fillTemplate(payload.template, payload.data);
  return { output };
}

function fillTemplate(value, data) {
  if (typeof value === 'string') {
    return value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
      const replacement = getPath(data, key);
      return replacement === undefined || replacement === null ? '' : String(replacement);
    });
  }
  if (Array.isArray(value)) return value.map((item) => fillTemplate(item, data));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillTemplate(item, data)]));
  }
  return value;
}

function getPath(object, dottedPath) {
  return dottedPath.split('.').reduce((current, key) => {
    if (current && Object.prototype.hasOwnProperty.call(current, key)) return current[key];
    return undefined;
  }, object);
}

async function emailTask(payload, context) {
  const delivery = {
    mode: config.emailMode,
    recipients: payload.recipients,
    subject: payload.subject,
    bodyLength: payload.body.length,
    sentAt: new Date().toISOString(),
    correlationId: context.correlationId
  };
  return delivery;
}

function resolveInputPath(inputPath) {
  if (path.isAbsolute(inputPath)) return inputPath;
  return path.resolve(config.rootDir, inputPath);
}

module.exports = { runTask, fillTemplate };
