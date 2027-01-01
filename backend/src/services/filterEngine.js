/**
 * Filter Engine Module
 * - Parses and validates filter query parameters (State, Status, Old Name presence, Capital range)
 * - Generates parameterized SQL WHERE clauses for SQLite
 * - Computes facet counts directly from SQLite
 */

function toList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item).split(','))
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return String(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toOptionalNumber(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function parseFilters(queryParams = {}) {
  const states = toList(queryParams.state);
  const statuses = toList(queryParams.status);
  const minCapital = toOptionalNumber(queryParams.minCapital);
  const maxCapital = toOptionalNumber(queryParams.maxCapital);

  let hasOldName = null;
  if (queryParams.hasOldName === 'true' || queryParams.hasOldName === true) {
    hasOldName = true;
  } else if (queryParams.hasOldName === 'false' || queryParams.hasOldName === false) {
    hasOldName = false;
  }

  return {
    states,
    statuses,
    hasOldName,
    minCapital,
    maxCapital,
  };
}

export function buildSqlWhere(filters) {
  const clauses = [];
  const params = [];

  if (filters.states.length > 0) {
    const placeholders = filters.states.map(() => '?').join(', ');
    clauses.push(`LOWER(state) IN (${placeholders})`);
    params.push(...filters.states.map((s) => s.toLowerCase()));
  }

  if (filters.statuses.length > 0) {
    const placeholders = filters.statuses.map(() => '?').join(', ');
    clauses.push(`LOWER(status) IN (${placeholders})`);
    params.push(...filters.statuses.map((s) => s.toLowerCase()));
  }

  if (filters.hasOldName === true) {
    clauses.push(`old_name != ''`);
  } else if (filters.hasOldName === false) {
    clauses.push(`old_name = ''`);
  }

  if (filters.minCapital !== null) {
    clauses.push(`paid_up_capital_inr >= ?`);
    params.push(filters.minCapital);
  }

  if (filters.maxCapital !== null) {
    clauses.push(`paid_up_capital_inr <= ?`);
    params.push(filters.maxCapital);
  }

  return {
    whereSql: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

export function hasActiveFilters(filters) {
  return (
    filters.states.length > 0 ||
    filters.statuses.length > 0 ||
    filters.hasOldName !== null ||
    filters.minCapital !== null ||
    filters.maxCapital !== null
  );
}

export function getAvailableFilters(db) {
  const states = db
    .prepare(
      `SELECT state AS value, COUNT(*) AS count
       FROM companies
       GROUP BY state
       ORDER BY state ASC`
    )
    .all();

  const statuses = db
    .prepare(
      `SELECT status AS value, COUNT(*) AS count
       FROM companies
       GROUP BY status
       ORDER BY count DESC, status ASC`
    )
    .all();

  const summary = db
    .prepare(
      `SELECT
         COUNT(*) AS totalCompanies,
         SUM(CASE WHEN old_name != '' THEN 1 ELSE 0 END) AS renamedCompanies,
         SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS activeCompanies,
         MIN(incorporated) AS earliestIncorporated,
         MAX(incorporated) AS latestIncorporated
       FROM companies`
    )
    .get();

  return {
    states,
    statuses,
    summary,
  };
}
