const ranges = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 6]
];

function nextRunFromCron(expr, from = new Date()) {
  const fields = String(expr).trim().split(/\s+/).map((part, index) => expandField(part, ranges[index]));
  const cursor = new Date(from.getTime() + 60000);
  cursor.setSeconds(0, 0);

  for (let i = 0; i < 366 * 24 * 60; i += 1) {
    if (
      fields[0].has(cursor.getMinutes()) &&
      fields[1].has(cursor.getHours()) &&
      fields[2].has(cursor.getDate()) &&
      fields[3].has(cursor.getMonth() + 1) &&
      fields[4].has(cursor.getDay())
    ) {
      return cursor.toISOString();
    }
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  throw new Error('Unable to calculate next cron run within one year');
}

function expandField(part, [min, max]) {
  if (part === '*') return range(min, max);
  if (part.startsWith('*/')) {
    const step = Number(part.slice(2));
    const values = new Set();
    for (let value = min; value <= max; value += step) values.add(value);
    return values;
  }
  const values = new Set(part.split(',').map(Number));
  for (const value of values) {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`Invalid cron value ${value}`);
    }
  }
  return values;
}

function range(min, max) {
  const values = new Set();
  for (let value = min; value <= max; value += 1) values.add(value);
  return values;
}

module.exports = { nextRunFromCron };
