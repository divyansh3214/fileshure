# SQLite Data and Seeding

## Prompt

FileSure seeds a local SQLite database from a CSV dataset at backend startup. Review the schema, seeding lifecycle, and deployment implications. Call out the risks of ephemeral storage and propose a practical persistence strategy for a growing dataset. Do not edit files.

## Assistant response

## Findings

The schema is a single `companies` table keyed by `company_number`, with fields for current and former names, normalized search keys, state, status, incorporation date, and paid up capital. It has B-tree indexes on the filter and name fields. The database enables WAL journaling and `synchronous=NORMAL`; the SQLite database and its WAL sidecar files need to live on the same persistent volume.

At startup, the backend creates the schema, then seeds from `companies.csv` only if the table is empty. A normal restart therefore leaves existing rows alone: it does not apply newer CSV contents. The seeder reads and parses the full CSV and runs its upserts in a transaction; `--force` deletes existing rows and reloads them. The current CSV is about 61 KB and the SQLite file about 279 KB.

## Deployment risk

The Render blueprint uses the free plan and doesn’t attach a disk. Render documents that free services have ephemeral filesystems: the local SQLite database is lost on redeploy, restart, or spin-down. Startup will then rebuild it from the bundled CSV, so the current behavior is recoverable while the CSV is available, but any database-only changes would be lost. Free services can’t use persistent disks. [Render free services](https://render.com/docs/free) · [Render persistent disks](https://render.com/docs/disks)

## Practical persistence path

For the current single-instance, read-heavy app, SQLite can remain a reasonable fit as the dataset grows. Use a paid Render web service with a persistent disk mounted at a stable path such as `/var/data`, and set `DB_PATH=/var/data/companies.db`. Keep the CSV as the import source, and make dataset refreshes explicit and versioned: the current “seed only when empty” behavior won’t update an already populated persistent database. Add a backup routine and verify restore from backup.

A Render disk is attached to one service instance, so this approach doesn’t support scaling the API to multiple instances; Render also notes that disk-backed deploys have a brief interruption. If you need multiple instances, higher write concurrency, or more robust managed backups, move the records to managed PostgreSQL and adapt the search layer.

One growth concern is separate from SQLite storage: `SearchService` loads every row into memory for Fuse.js at startup, and search fetches all rows matching filters before ranking and paginating in application code. That will likely become the scaling limit before the database file itself does. For a substantially larger dataset, plan to move filtering, ranking candidates, and pagination toward indexed database queries and benchmark the search behavior at realistic sizes.

## Follow-up: check the CSV import path

**User:** Check whether startup loads the company CSV correctly and whether a restart overwrites an existing database. Explain the behavior before suggesting a data refresh.

**Assistant:** Startup seeds only when the table is empty. A populated database is left as-is unless the seeder runs with `force`; the CSV import and upserts run in a transaction. That means a changed CSV does not refresh a persistent database automatically. Use a deliberate, versioned import or an explicit reseed when updating source data.

## Data flow and code reference

At startup, `seedDatabase()` skips a populated database unless forced; otherwise it reads the CSV, normalizes names, and runs the upserts in a SQLite transaction. This excerpt is from `backend/src/db/seed.js`:

```js
const existing = db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;
if (existing > 0 && !force) return { seeded: false, count: existing };

const content = fs.readFileSync(csvPath, 'utf-8');
const records = parseCsvRecords(content);

const insertMany = db.transaction((rows) => {
  if (force) db.prepare('DELETE FROM companies').run();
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
```


