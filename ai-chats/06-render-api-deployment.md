# Render API Deployment

## Prompt

FileSure’s Express API runs on Render and uses better-sqlite3. I pinned its runtime to Node 22 after the native module failed to build on Node 26. Explain how to keep this deployment reproducible and what health checks and startup logs should confirm. Do not edit files.

## Assistant response

FileSure already has two useful pieces in place: `backend/package.json` declares Node `22.x`, and [render.yaml](/C:/Users/divya/Desktop/fileshure/render.yaml) checks `/api/health`. The backend also has a `package-lock.json`.

To make deployments more reproducible:

- **Pin Node on Render to an exact Node 22 patch version** with the `NODE_VERSION` environment variable. Render gives that setting priority over `.node-version`, `.nvmrc`, and `engines.node`; `22.x` can still resolve to a newer 22.x patch over time. Update the pin deliberately when you choose to upgrade. [Render’s Node version guidance](https://render.com/docs/node-version)
- **Use `npm ci` as the build command** so Render installs the versions recorded in the lockfile and fails if the manifest and lockfile drift. Commit `backend/package-lock.json` whenever dependencies change.
- **Keep `better-sqlite3` in production dependencies** and treat any version change as a native-module change: rebuild and confirm it works under the pinned Node runtime.
- **Keep the start command as `npm start`** and have the app use Render’s `PORT` setting. The current server reads `config.port`; confirm it honors the platform-provided port.

The existing health endpoint returns `status: "ok"` and the indexed company count after querying the search service. Render considers an HTTP check successful when it gets a 2xx or 3xx response within five seconds, so the expected healthy result is HTTP 200 with a nonzero `indexedCompanies` count. [Render health checks](https://render.com/docs/health-checks)

Startup logs should make the sequence clear: the selected Node version, successful dependency installation including `better-sqlite3`, then either “Initialized SQLite database…” or “Loaded existing SQLite database…” with the expected company count, followed by the API listening message. The current app logs the database outcome and listening port, but not Node’s version; check Render’s build output for the runtime version, or add an explicit startup version log later if you want it visible in runtime logs.

## Follow-up: troubleshoot a failed Render health check

**User:** The API health check is failing after a restart. Trace startup in order and tell me what logs or response field would narrow down the failure.

**Assistant:** Check that the service starts from the `backend` directory, installs the lockfile dependencies, opens or initializes SQLite, seeds the expected rows, builds `SearchService`, and listens on Render’s `PORT`. Then request `/api/health`; a healthy response should be HTTP 200 with `status: "ok"` and a nonzero `indexedCompanies` count. Use Render build logs for the Node and native module install steps, then runtime logs for database initialization and the listening message.

## Data flow and code reference

The server opens SQLite, seeds if needed, builds the search index, creates the Express app, then listens on the configured port. Render polls the health route declared in `render.yaml`.

```js
// backend/src/server.js
function start() {
  const db = getDatabase();
  const seedResult = seedDatabase(db, config.csvPath);
  const searchService = new SearchService(db);
  const app = createApp(searchService);
  const server = app.listen(config.port);
  // Register SIGINT/SIGTERM handlers to close the server and database.
}

// Inside createApp(searchService):
app.get('/api/health', (_req, res) => {
  const filters = searchService.getFilters();
  res.json({
    status: 'ok',
    service: 'filesure-company-search-api',
    indexedCompanies: filters.summary.totalCompanies,
  });
});
```


