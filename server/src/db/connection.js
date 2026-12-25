import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { serverConfig } from '../config.js';
import { SCHEMA_SQL } from './schema.js';

export function createDatabase(dbPath = serverConfig.databasePath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA_SQL);
  return db;
}

let sharedDb = null;

export function getDatabase() {
  if (!sharedDb) {
    sharedDb = createDatabase();
  }
  return sharedDb;
}

export function closeDatabase() {
  if (sharedDb) {
    sharedDb.close();
    sharedDb = null;
  }
}
