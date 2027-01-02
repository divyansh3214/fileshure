# FileSure Architecture Review

## Prompt

I have a working FileSure prototype: React/Vite frontend, Express API, and SQLite seeded from CSV. Review the current component boundaries and data flow, then give me a prioritized architecture review focused on what to keep simple now and what to separate if usage grows. Treat this as a review only; do not edit files.

## Assistant response

## Architecture review

The prototype has a sensible shape for its current scale: a small React app talks to a thin Express API, and the backend separates query processing, filtering, ranking, and search orchestration. The 600 row dataset makes the in memory ranking approach reasonable today. The main thing to protect is that separation; the main thing to watch is that the README describes SQL driven search more strongly than the code actually implements.

### Priorities

1. **Keep the backend service boundaries; make search semantics the shared contract.**  
   `queryProcessor.js`, `filterEngine.js`, and `rankingEngine.js` each have a clear job. `searchService.js` coordinates them and shapes the response used by the UI. That is a good boundary to preserve. If new clients arrive, keep this response contract stable and treat diagnostics as part of it: the UI displays match tiers, normalization details, and filter effects.

2. **Fix the filtered fuzzy-search behavior before adding more data.**  
   SQL filters are applied to produce `candidates`, but Fuse searches the full in memory index and returns at most 200 hits before `rankCandidates` removes hits outside those candidates. With enough matches, relevant filtered results can be excluded by that cutoff before filtering happens. At 600 records this may be uncommon; as usage and data grow, it becomes a correctness issue. A future search implementation should apply filters before fuzzy candidate selection, or use an index/query strategy that can do both.

3. **Plan to replace full-table work when the dataset grows.**  
   Each non-empty query reads all matching SQL candidates into Node, scans them for deterministic matches, ranks the results in memory, and slices the page afterward. The DB indexes help filters and some lookups, but they do not make the name matching and pagination database-driven. That is fine for a seeded demo. When measured latency or dataset size calls for it, move candidate generation and paging into a search-capable query layer, retaining the ranking rules and API response shape as much as practical.

4. **Keep `App.jsx` as the coordinator for now; split by state ownership if it gets harder to change.**  
   `App` owns search/filter/paging state, local persistence, exports, toast behavior, and modal/drawer selection. The components are mostly presentational, which keeps the current design easy to follow. If features continue to accumulate, extract the search request and debounce lifecycle into a hook, and the saved/recent/theme persistence into a small storage hook or context. Avoid adding a broad state framework until there is real cross-screen or shared-client pressure.

5. **Make index freshness explicit if the data stops being immutable.**  
   `SearchService` loads all rows, builds Fuse, and caches filter facets once at startup. That matches the CSV-seeded prototype. If records can be updated while the process runs, database reads and search results can diverge until refresh/restart. At that point, give writes a clear ownership path that updates or rebuilds the index and facets, or move the search index to a layer with built-in update semantics.

6. **Treat deployment and persistence as the first operational boundary to revisit.**  
   SQLite plus `better-sqlite3` is straightforward for a single-instance app. The DB path is local to the service by default, and the in-memory search index is process-local. If you need multiple instances, durable production updates, or coordinated writes, move persistence and search indexing to infrastructure designed for that deployment shape. Don’t migrate preemptively for the current demo.

### Data flow

The frontend’s `App` debounces the query and sends query, filters, sort, and paging through `api/companies.js`. `HeroSearch` separately calls the suggestion endpoint. Express routes delegate to `SearchService`; that service parses the query, builds parameterized SQL filters, reads candidate rows, ranks them with deterministic rules and Fuse hits, and returns results plus pagination and diagnostics. The detail modal fetches a selected company and related entities on demand.

The clearest future separation point is between **candidate retrieval** and **ranking** in `SearchService`. Keeping those responsibilities distinct will let you change the data/index strategy without rewriting the ranking logic or frontend contract.

### Documentation mismatch to resolve

**User:** Before we add more features, check whether the README’s description matches the actual search path.

**Assistant:** There are two boundaries to keep accurate in the diagram and README. The service fetches filtered candidates from SQLite, then runs deterministic ranking, Fuse matching, totals, sorting, and page slicing in Node. Also, the Fuse index is built in memory from the database at startup. So the actual per-request order is **filter and fetch candidate rows → rank those candidates**, not “rank, then query SQLite.” I’ve drawn that source-backed order below.

### Follow-up: trace a search request

**User:** Trace one search from the React input through the API and back to the results. Keep the existing component boundaries and point out where each step happens.

**Assistant:** `App` debounces the entered query and calls the frontend API helper. Express routes the request to `SearchService`; the service processes the query, gets filter candidates from SQLite, ranks them, and returns results plus pagination and diagnostics. The UI passes that response to results and diagnostics; a selected company can trigger a detail lookup.

```text
User
  ↓
React frontend (Tailwind CSS + Vite)
  │ HTTP REST request
  ↓
Backend API (Node.js + Express)
  ↓
SearchService
  ├─ Query processing: normalize text, expand abbreviations, detect CIN
  ├─ Filter engine: build parameterized SQLite filters
  │    ↓
  │  SQLite candidate rows (seeded from backend/data/companies.csv at startup)
  └─ Ranking engine: exact → prefix → contains → fuzzy (Fuse.js index in memory)
       ↓
Ranked JSON response: results + pagination + diagnostics
  ↓
React results, live pipeline diagnostics, and company detail modal
```

#### Code reference: frontend request and backend pipeline

The following excerpts are from the current implementation. `App` supplies the query and controls, the API helper builds the request, and `SearchService` retrieves filtered candidates and ranks them.

```js
// frontend/src/api/companies.js
export function searchCompanies(params, signal) {
  return fetchJson(buildUrl('/api/companies/search', params), { signal });
}

// backend/src/services/searchService.js
const processedQuery = processQuery(params.q || '');
const filters = parseFilters(params);
const { whereSql, params: sqlParams } = buildSqlWhere(filters);
const candidates = this.db.prepare(`SELECT company_number, name, old_name
  FROM companies ${whereSql}`).all(...sqlParams);
const fuseResults = processedQuery.isFullCin
  ? []
  : this.fuse.search(processedQuery.normalized, {
      limit: Math.min(200, this.totalIndexed),
    });
const rankedOutput = rankCandidates({ candidates, fuseResults, processedQuery, sortMode });
```

Review only; no application source files changed.


