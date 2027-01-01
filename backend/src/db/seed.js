import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { config } from '../config.js';
import { getDatabase } from './database.js';
import { normalizeText, stripLegalSuffix } from '../services/queryProcessor.js';

/**
 * RFC-4180 aware CSV line parser (handles quoted commas and escaped quotes).
 */
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

export function parseCsvRecords(csvContent) {
  const lines = csvContent
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return [];
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const records = [];

  for (let i = 1; i < lines.length; i += 1) {
    const values = parseCsvLine(lines[i]);
    if (values.length < headers.length) {
      continue;
    }
    const row = {};
    for (let j = 0; j < headers.length; j += 1) {
      row[headers[j]] = (values[j] ?? '').trim();
    }
    if (!row.company_number || !row.name) {
      continue;
    }
    records.push({
      company_number: row.company_number,
      name: row.name,
      old_name: row.old_name || '',
      state: row.state,
      incorporated: row.incorporated,
      status: row.status,
      paid_up_capital_inr: Number.parseInt(row.paid_up_capital_inr, 10) || 0,
    });
  }

  return records;
}

export function seedDatabase(db = getDatabase(), csvPath = config.csvPath, options = {}) {
  const { force = false } = options;
  const existing = db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;

  if (existing > 0 && !force) {
    return { seeded: false, count: existing };
  }

  if (!fs.existsSync(csvPath)) {
    throw new Error(`CSV seed file not found at ${csvPath}`);
  }

  const content = fs.readFileSync(csvPath, 'utf-8');
  const records = parseCsvRecords(content);

  const upsert = db.prepare(`
    INSERT INTO companies (
      company_number,
      name,
      old_name,
      normalized_name,
      normalized_old_name,
      core_name,
      core_old_name,
      state,
      incorporated,
      status,
      paid_up_capital_inr
    ) VALUES (
      @company_number,
      @name,
      @old_name,
      @normalized_name,
      @normalized_old_name,
      @core_name,
      @core_old_name,
      @state,
      @incorporated,
      @status,
      @paid_up_capital_inr
    )
    ON CONFLICT(company_number) DO UPDATE SET
      name = excluded.name,
      old_name = excluded.old_name,
      normalized_name = excluded.normalized_name,
      normalized_old_name = excluded.normalized_old_name,
      core_name = excluded.core_name,
      core_old_name = excluded.core_old_name,
      state = excluded.state,
      incorporated = excluded.incorporated,
      status = excluded.status,
      paid_up_capital_inr = excluded.paid_up_capital_inr
  `);

  const insertMany = db.transaction((rows) => {
    if (force) {
      db.prepare('DELETE FROM companies').run();
    }
    for (const row of rows) {
      const normalizedName = normalizeText(row.name);
      const normalizedOldName = normalizeText(row.old_name);
      upsert.run({
        ...row,
        normalized_name: normalizedName,
        normalized_old_name: normalizedOldName,
        core_name: stripLegalSuffix(normalizedName),
        core_old_name: stripLegalSuffix(normalizedOldName),
      });
    }
  });

  insertMany(records);
  return { seeded: true, count: records.length };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const force = process.argv.includes('--force');
  const db = getDatabase();
  const result = seedDatabase(db, config.csvPath, { force });
  console.log(
    result.seeded
      ? `Seeded ${result.count} companies into ${config.dbPath}`
      : `Database already contains ${result.count} companies (use --force to re-seed)`
  );
  db.close();
}
