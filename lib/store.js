/**
 * Простое JSON-хранилище с атомарной записью.
 * Файл: data/db.json — создаётся автоматически при первом обращении.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY = {
  counters: { order: 0, ticket: 0 },
  orders: [],
  contacts: [],
  subscribers: [],
  createdAt: new Date().toISOString(),
};

function load() {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return structuredClone(EMPTY);
  }
}

function save(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE); // атомарная подмена
}

function append(collection, record) {
  const db = load();
  if (!Array.isArray(db[collection])) db[collection] = [];
  db[collection].push({ ...record, at: new Date().toISOString() });
  save(db);
  return record;
}

function find(collection, predicate) {
  return load()[collection]?.filter(predicate) ?? [];
}

function has(collection, predicate) {
  return find(collection, predicate).length > 0;
}

function nextId(kind) {
  const db = load();
  db.counters[kind] = (db.counters[kind] || 0) + 1;
  save(db);
  return db.counters[kind];
}

function stats() {
  const db = load();
  return {
    orders: db.orders.length,
    contacts: db.contacts.length,
    subscribers: db.subscribers.length,
  };
}

module.exports = { append, find, has, nextId, stats, load, save };
