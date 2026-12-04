'use strict';

const { DatabaseSync } = require('node:sqlite');
const { dbPath, dbDebugSql } = require('../config');
const { wrapDb } = require('./sql-logger');

let db;
let wrappedDb;

function getDb() {
  if (!db) {
    const raw = new DatabaseSync(dbPath);
    raw.exec('PRAGMA journal_mode=WAL');
    raw.exec('PRAGMA foreign_keys=ON');
    db = raw;
  }
  return db;
}

function getWrappedDb() {
  if (!dbDebugSql) return getDb();
  if (!wrappedDb) wrappedDb = wrapDb(getDb());
  return wrappedDb;
}

function parseRow(table, row) {
  if (!row) return null;
  const parsedRow = { ...row };
  if ('address' in parsedRow && typeof parsedRow.address === 'string') {
    try {
      parsedRow.address = JSON.parse(parsedRow.address);
    } catch (_) {}
  }
  if ('company' in parsedRow && typeof parsedRow.company === 'string') {
    try {
      parsedRow.company = JSON.parse(parsedRow.company);
    } catch (_) {}
  }
  if ('completed' in parsedRow) {
    parsedRow.completed = Boolean(parsedRow.completed);
  }
  return parsedRow;
}

const TABLES = ['users', 'posts', 'comments', 'albums', 'photos', 'todos'];

const FILTER_COLS = {
  users: ['id', 'name', 'username', 'email', 'phone', 'website'],
  posts: ['id', 'userId', 'title'],
  comments: ['id', 'postId', 'name', 'email'],
  albums: ['id', 'userId', 'title'],
  photos: ['id', 'albumId', 'title', 'url', 'thumbnailUrl'],
  todos: ['id', 'userId', 'title', 'completed'],
};

function buildWhere(table, query) {
  const filterColumns = FILTER_COLS[table] || [];
  const clauses = [];
  const values = [];

  for (const [queryKey, queryValue] of Object.entries(query)) {
    if (filterColumns.includes(queryKey)) {
      clauses.push(`${queryKey} = ?`);
      values.push(queryKey === 'completed' ? (queryValue === 'true' ? 1 : 0) : queryValue);
    }
  }
  return {
    where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '',
    values,
  };
}

function listAll(table, query = {}) {
  const database = getWrappedDb();
  const { where, values } = buildWhere(table, query);
  const rows = database.prepare(`SELECT * FROM ${table}${where}`).all(...values);
  return rows.map((r) => parseRow(table, r));
}

function getOne(table, id) {
  const database = getWrappedDb();
  const row = database.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id);
  return parseRow(table, row);
}

function insertOne(table, data) {
  const database = getWrappedDb();
  const insertColumns = Object.keys(data);
  const placeholders = insertColumns.map(() => '?').join(',');
  const insertValues = insertColumns.map((columnName) => {
    if (typeof data[columnName] === 'object' && data[columnName] !== null)
      return JSON.stringify(data[columnName]);
    if (typeof data[columnName] === 'boolean') return data[columnName] ? 1 : 0;
    return data[columnName];
  });
  const result = database
    .prepare(`INSERT INTO ${table} (${insertColumns.join(',')}) VALUES (${placeholders})`)
    .run(...insertValues);
  return getOne(table, result.lastInsertRowid);
}

function updateOne(table, id, data, replace = false) {
  const database = getWrappedDb();
  const existing = getOne(table, id);
  if (!existing) return null;
  const merged = replace ? { ...data, id } : { ...existing, ...data, id };
  const updateColumns = Object.keys(merged).filter((columnName) => columnName !== 'id');
  const setClauses = updateColumns.map((columnName) => `${columnName} = ?`).join(', ');
  const updateValues = updateColumns.map((columnName) => {
    if (typeof merged[columnName] === 'object' && merged[columnName] !== null)
      return JSON.stringify(merged[columnName]);
    if (typeof merged[columnName] === 'boolean') return merged[columnName] ? 1 : 0;
    return merged[columnName] ?? null;
  });
  database.prepare(`UPDATE ${table} SET ${setClauses} WHERE id = ?`).run(...updateValues, id);
  return getOne(table, id);
}

function deleteOne(table, id) {
  const database = getWrappedDb();
  const existing = getOne(table, id);
  if (!existing) return null;
  database.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
  return existing;
}

function nextId(table) {
  const database = getWrappedDb();
  const row = database.prepare(`SELECT MAX(id) as m FROM ${table}`).get();
  return (row.m || 0) + 1;
}

module.exports = {
  getDb,
  getWrappedDb,
  listAll,
  getOne,
  insertOne,
  updateOne,
  deleteOne,
  nextId,
  TABLES,
};
