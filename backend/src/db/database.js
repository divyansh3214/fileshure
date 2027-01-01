import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from '../config.js';

let dbInstance = null;

export function getDatabase(customPath) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const targetPath = customPath || config.dbPath;
  const dir = path.dirname(targetPath);
  if (targetPath !== ':memory:' && !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(targetPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  initializeSchema(db);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      company_number TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      old_name TEXT NOT NULL DEFAULT '',
      normalized_name TEXT NOT NULL,
      normalized_old_name TEXT NOT NULL DEFAULT '',
      core_name TEXT NOT NULL,
      core_old_name TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL,
      incorporated TEXT NOT NULL,
      status TEXT NOT NULL,
      paid_up_capital_inr INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_companies_state ON companies(state);
    CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);
    CREATE INDEX IF NOT EXISTS idx_companies_name_norm ON companies(normalized_name);
    CREATE INDEX IF NOT EXISTS idx_companies_old_name_norm ON companies(normalized_old_name);
    CREATE INDEX IF NOT EXISTS idx_companies_core_name ON companies(core_name);
    CREATE INDEX IF NOT EXISTS idx_companies_core_old_name ON companies(core_old_name);
    CREATE INDEX IF NOT EXISTS idx_companies_incorporated ON companies(incorporated);
    CREATE INDEX IF NOT EXISTS idx_companies_capital ON companies(paid_up_capital_inr);
  `);
}

export function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
