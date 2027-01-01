import assert from 'node:assert/strict';
import test from 'node:test';
import { getDatabase } from '../db/database.js';
import { seedDatabase } from '../db/seed.js';
import { config } from '../config.js';
import { MAX_QUERY_LENGTH, processQuery } from './queryProcessor.js';
import { SearchService } from './searchService.js';

function createService() {
  const db = getDatabase(':memory:');
  const seed = seedDatabase(db, config.csvPath, { force: true });
  return { service: new SearchService(db), count: seed.count, db };
}

test('seeds all company records from CSV', () => {
  const { count, db } = createService();
  assert.equal(count, 600);
  db.close();
});

test('normalizes punctuation and corporate abbreviations', () => {
  const result = processQuery('  Girnar Infra (India) Pvt. Ltd.  ');
  assert.equal(result.normalized, 'girnar infra india private limited');
  assert.equal(result.core, 'girnar infra india');
  assert.ok(result.normalizations.includes('expanded corporate abbreviations'));
});

test('ranks exact CIN match at score 100', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'U91543WB1991PTC100411' });
  assert.ok(res.results.length >= 1);
  assert.equal(res.results[0].company_number, 'U91543WB1991PTC100411');
  assert.equal(res.results[0].match.tier, 'exact');
  assert.equal(res.results[0].match.field, 'company_number');
  assert.equal(res.results[0].match.score, 100);
  db.close();
});

test('matches previous company names (old_name) with abbreviation expansion', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'Everline Foods Private Limited' });
  const hit = res.results.find((r) => r.company_number === 'U91543WB1991PTC100411');
  assert.ok(hit, 'Expected Quillon Agro India Private Limited to match via old_name');
  assert.equal(hit.match.field, 'old_name');
  assert.equal(hit.match.tier, 'exact');
  db.close();
});

test('handles typos via Fuse.js fuzzy matching', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'Zephyrs Chemcials' });
  assert.ok(res.results.length > 0, 'Expected fuzzy results for misspelled query');
  assert.ok(
    res.results.some((r) => r.name.includes('Zephyrus Chemicals')),
    'Expected Zephyrus Chemicals in fuzzy results'
  );
  assert.equal(res.results[0].match.tier, 'fuzzy');
  db.close();
});

test('applies state and status filters strictly', () => {
  const { service, db } = createService();
  const res = service.search({
    q: 'Bluepeak',
    state: 'Maharashtra',
    status: 'Active',
  });
  assert.ok(res.results.length > 0);
  for (const item of res.results) {
    assert.equal(item.state, 'Maharashtra');
    assert.equal(item.status, 'Active');
  }
  db.close();
});

test('supports exact > prefix > fuzzy ordering for same brand', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'Udayan Healthcare Limited' });
  assert.equal(res.results[0].name, 'Udayan Healthcare Limited');
  assert.equal(res.results[0].match.tier, 'exact');
  assert.ok(res.results[0].match.score > 90);
  db.close();
});

test('handles punctuation-only invalid input without returning all records', () => {
  const { service, db } = createService();
  const res = service.search({ q: '@@@###$$$---' });
  assert.equal(res.query.invalidQuery, true);
  assert.equal(res.pagination.total, 0);
  assert.equal(res.results.length, 0);
  db.close();
});

test('safely truncates very long queries without crashing', () => {
  const { service, db } = createService();
  const longQuery = 'Bluepeak Chemicals Private Limited '.repeat(15);
  const res = service.search({ q: longQuery });
  assert.equal(res.query.truncated, true);
  assert.equal(res.query.maxLength, MAX_QUERY_LENGTH);
  assert.ok(res.query.raw.length <= MAX_QUERY_LENGTH);
  assert.ok(res.diagnostics.latencyMs < 250);
  db.close();
});

test('flags unmatched 21-character CIN lookup explicitly', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'U99999ZZ2099PTC000000' });
  assert.equal(res.pagination.total, 0);
  assert.equal(res.diagnostics.unmatchedCin, true);
  db.close();
});

test('reports unfiltered match count when active filters produce zero results', () => {
  const { service, db } = createService();
  const res = service.search({ q: 'U91543WB1991PTC100411', state: 'Rajasthan' });
  assert.equal(res.pagination.total, 0);
  assert.equal(res.diagnostics.totalIgnoringFilters, 1);
  db.close();
});
