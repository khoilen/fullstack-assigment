const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');

class ScheduleRepository {
  constructor(file = config.dbFile) {
    this.file = file;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!fs.existsSync(file)) this.#write({ schedules: [] });
  }

  list() {
    return this.#read().schedules.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  findById(id) {
    return this.#read().schedules.find((schedule) => schedule.id === id) || null;
  }

  findByIdempotencyKey(idempotencyKey) {
    if (!idempotencyKey) return null;
    return this.#read().schedules.find((schedule) => schedule.idempotencyKey === idempotencyKey) || null;
  }

  create(schedule) {
    const db = this.#read();
    db.schedules.push(schedule);
    this.#write(db);
    return schedule;
  }

  update(id, patch) {
    const db = this.#read();
    const index = db.schedules.findIndex((schedule) => schedule.id === id);
    if (index === -1) return null;
    db.schedules[index] = {
      ...db.schedules[index],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.#write(db);
    return db.schedules[index];
  }

  updateWith(id, updater) {
    const db = this.#read();
    const index = db.schedules.findIndex((schedule) => schedule.id === id);
    if (index === -1) return null;
    db.schedules[index] = {
      ...updater(db.schedules[index]),
      updatedAt: new Date().toISOString()
    };
    this.#write(db);
    return db.schedules[index];
  }

  due(now = new Date()) {
    const nowMs = now.getTime();
    return this.#read().schedules.filter((schedule) => {
      return ['pending', 'retrying'].includes(schedule.status) && new Date(schedule.nextRunAt).getTime() <= nowMs;
    });
  }

  #read() {
    if (!fs.existsSync(this.file)) return { schedules: [] };
    const raw = fs.readFileSync(this.file, 'utf8');
    if (!raw.trim()) return { schedules: [] };
    return JSON.parse(raw);
  }

  #write(db) {
    const temp = `${this.file}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(db, null, 2));
    fs.renameSync(temp, this.file);
  }
}

module.exports = { ScheduleRepository };
