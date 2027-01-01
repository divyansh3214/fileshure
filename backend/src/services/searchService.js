import Fuse from 'fuse.js';
import { performance } from 'node:perf_hooks';
import { getDatabase } from '../db/database.js';
import { processQuery } from './queryProcessor.js';
import { parseFilters, buildSqlWhere, hasActiveFilters, getAvailableFilters } from './filterEngine.js';
import { rankCandidates, sortResults } from './rankingEngine.js';

const FUSE_OPTIONS = {
  includeScore: true,
  includeMatches: true,
  ignoreLocation: true,
  shouldSort: true,
  minMatchCharLength: 2,
  threshold: 0.36,
  distance: 100,
  keys: [
    { name: 'normalized_name', weight: 0.42 },
    { name: 'core_name', weight: 0.25 },
    { name: 'normalized_old_name', weight: 0.18 },
    { name: 'core_old_name', weight: 0.1 },
    { name: 'company_number', weight: 0.05 },
  ],
};

function extractSuggestionBrand(company, field) {
  const source = field === 'old_name' && company.old_name ? company.old_name : company.name;
  return source
    .replace(/\s*\(India\)\s*/i, ' ')
    .replace(/\s*(Private Limited|Limited|Pvt\.? Ltd\.?)\s*$/i, '')
    .trim();
}

export class SearchService {
  constructor(db = getDatabase()) {
    this.db = db;
    this.allRows = [];
    this.fuse = null;
    this.refreshIndex();
  }

  refreshIndex() {
    this.allRows = this.db
      .prepare(
        `SELECT company_number, name, old_name, normalized_name, normalized_old_name,
                core_name, core_old_name, state, incorporated, status, paid_up_capital_inr
         FROM companies`
      )
      .all();

    this.totalIndexed = this.allRows.length;
    this.fuse = new Fuse(this.allRows, FUSE_OPTIONS);
    this.filterCache = getAvailableFilters(this.db);
  }

  getFilters() {
    return this.filterCache;
  }

  getCompanyByNumber(companyNumber) {
    const id = String(companyNumber || '').trim().toUpperCase();
    if (!id) return null;

    const company = this.db
      .prepare(
        `SELECT company_number, name, old_name, state, incorporated, status, paid_up_capital_inr
         FROM companies
         WHERE UPPER(company_number) = ?`
      )
      .get(id);

    if (!company) return null;

    const brandPrefix = company.name.split(' ')[0];
    const related = this.db
      .prepare(
        `SELECT company_number, name, old_name, state, incorporated, status, paid_up_capital_inr
         FROM companies
         WHERE company_number != ?
           AND (LOWER(name) LIKE LOWER(?) OR state = ?)
         ORDER BY
           CASE WHEN LOWER(name) LIKE LOWER(?) THEN 0 ELSE 1 END,
           paid_up_capital_inr DESC
         LIMIT 5`
      )
      .all(company.company_number, `${brandPrefix}%`, company.state, `${brandPrefix}%`);

    return { company, related };
  }

  search(params = {}) {
    const startedAt = performance.now();
    const processedQuery = processQuery(params.q || '');
    const filters = parseFilters(params);
    const filtersActive = hasActiveFilters(filters);
    const sortMode = params.sort || (processedQuery.isBlank ? 'capital_desc' : 'relevance');
    const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(params.limit, 10) || 20));

    // Step 1: Apply Filter Engine via parameterized SQLite query
    const { whereSql, params: sqlParams } = buildSqlWhere(filters);
    const candidates = this.db
      .prepare(
        `SELECT company_number, name, old_name, normalized_name, normalized_old_name,
                core_name, core_old_name, state, incorporated, status, paid_up_capital_inr
         FROM companies
         ${whereSql}`
      )
      .all(...sqlParams);

    let orderedResults = [];
    let tiers = { exact: 0, prefix: 0, contains: 0, fuzzy: 0 };
    let oldNameMatches = 0;
    let didYouMean = null;
    let invalidQuery = false;
    let queryTooShort = false;
    let unmatchedCin = false;
    let totalIgnoringFilters = null;

    if (processedQuery.isInvalid) {
      // Non-empty input containing only symbols / punctuation
      invalidQuery = true;
      orderedResults = [];
    } else if (processedQuery.isBlank) {
      // True browse mode: empty input shows filtered companies cleanly sorted
      const mapped = candidates.map((c) => ({
        company_number: c.company_number,
        name: c.name,
        old_name: c.old_name,
        state: c.state,
        incorporated: c.incorporated,
        status: c.status,
        paid_up_capital_inr: c.paid_up_capital_inr,
        match: null,
      }));
      orderedResults = sortResults(
        mapped,
        sortMode === 'relevance' ? 'capital_desc' : sortMode
      );
    } else if (processedQuery.isTooShort) {
      // Single-character query: exact prefix matches only (avoid noisy fuzzy results)
      queryTooShort = true;
      const ch = processedQuery.normalized;
      const matches = candidates
        .filter((c) => c.normalized_name.startsWith(ch) || (c.normalized_old_name && c.normalized_old_name.startsWith(ch)))
        .map((c) => ({
          company_number: c.company_number,
          name: c.name,
          old_name: c.old_name,
          state: c.state,
          incorporated: c.incorporated,
          status: c.status,
          paid_up_capital_inr: c.paid_up_capital_inr,
          match: {
            tier: 'prefix',
            field: c.normalized_name.startsWith(ch) ? 'name' : 'old_name',
            score: 75,
            reason: 'Starts with letter',
          },
        }));
      orderedResults = sortResults(matches, sortMode);
      tiers.prefix = orderedResults.length;
    } else {
      // Step 2: Run Fuse.js fuzzy search (typo tolerance across name, old_name, CIN)
      const searchString = processedQuery.isCinLike
        ? processedQuery.upperCompact
        : processedQuery.normalized;

      // Guard Fuse.js from very long strings — use at most 80 chars for fuzzy pattern matching
      const fusePattern = searchString.length > 80 ? searchString.slice(0, 80) : searchString;
      const fuseResults = processedQuery.isFullCin
        ? []
        : this.fuse.search(fusePattern, { limit: Math.min(200, this.totalIndexed) });

      // Step 3: Run Ranking Engine (Exact -> Prefix -> Contains -> Fuzzy)
      const rankedOutput = rankCandidates({
        candidates,
        fuseResults,
        processedQuery,
        sortMode,
      });

      orderedResults = rankedOutput.ranked;
      tiers = rankedOutput.tiers;
      oldNameMatches = rankedOutput.oldNameMatches;

      // Detect invalid / unmatched CIN lookup
      if (processedQuery.isFullCin && orderedResults.length === 0) {
        unmatchedCin = true;
      }

      // If zero matches with active filters, check whether removing filters yields matches
      if (orderedResults.length === 0 && filtersActive) {
        const unfiltered = rankCandidates({
          candidates: this.allRows,
          fuseResults,
          processedQuery,
          sortMode,
        });
        totalIgnoringFilters = unfiltered.ranked.length;
      }

      // Provide a gentle "Did you mean?" hint when only fuzzy hits exist
      if (
        tiers.exact === 0 &&
        tiers.prefix === 0 &&
        tiers.contains === 0 &&
        orderedResults.length > 0
      ) {
        const top = orderedResults[0];
        const suggestion = extractSuggestionBrand(top, top.match?.field);
        if (suggestion && suggestion.toLowerCase() !== processedQuery.raw.toLowerCase()) {
          didYouMean = suggestion;
        }
      }
    }

    const total = orderedResults.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;
    const pagedResults = orderedResults.slice(offset, offset + limit);
    const latencyMs = Number((performance.now() - startedAt).toFixed(2));

    return {
      query: {
        raw: processedQuery.raw,
        normalized: processedQuery.normalized,
        core: processedQuery.core,
        originalLength: processedQuery.originalLength,
        maxLength: processedQuery.maxLength,
        truncated: processedQuery.truncated,
        isCinLike: processedQuery.isCinLike,
        isFullCin: processedQuery.isFullCin,
        invalidQuery,
        queryTooShort,
        normalizations: processedQuery.normalizations,
      },
      filters,
      sort: sortMode,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
      diagnostics: {
        latencyMs,
        scannedCount: candidates.length,
        totalIndexed: this.totalIndexed,
        tiers,
        oldNameMatches,
        didYouMean,
        unmatchedCin,
        totalIgnoringFilters,
      },
      results: pagedResults,
    };
  }

  suggest(queryText = '', limit = 6) {
    const q = String(queryText || '').trim();
    if (!q) return [];
    const output = this.search({ q, limit: Math.min(10, Math.max(1, limit)), page: 1 });
    return output.results.map((item) => ({
      company_number: item.company_number,
      name: item.name,
      old_name: item.old_name,
      state: item.state,
      status: item.status,
      match: item.match,
    }));
  }
}
