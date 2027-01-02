# CORS and Environment Configuration

## Prompt

FileSure has a Vercel frontend and a Render API. Review the CORS_ORIGINS and ALLOW_VERCEL_PREVIEWS setup and propose a secure, low-maintenance production and preview configuration. Distinguish public build-time values from secrets. Do not edit files.

## Assistant response

## Recommended configuration

- **Production Render service:** Set `CORS_ORIGINS` to the exact Vercel production origin, for example `https://fileshure.vercel.app`. Keep `ALLOW_VERCEL_PREVIEWS=false`.
- **Vercel preview builds:** The current `ALLOW_VERCEL_PREVIEWS=true` rule accepts every `https://<name>.vercel.app` origin. That lets unrelated Vercel projects make browser requests to the API. For a tighter setup, use an explicit allowlist of the preview origins you need, or change the preview check to match only this project’s Vercel preview hostname pattern. If previews need broad access for a team workflow, keep the flag enabled with that tradeoff understood.
- **Frontend on Vercel:** Set `VITE_API_URL` to the Render API’s public URL in the relevant Vercel environments. It is a public build-time value bundled into browser JavaScript, not a secret.
- **Local development:** Keep the documented localhost origins in `backend/.env`; leave `VITE_API_URL` empty to use Vite’s `/api` proxy.

`CORS_ORIGINS` and `ALLOW_VERCEL_PREVIEWS` are server-side policy settings, not credentials. `render.yaml` marks `CORS_ORIGINS` as `sync: false`, so configure it in Render’s environment settings. I found no API keys or other credentials in the searched configuration; if secrets are added later, keep them in Render’s secret environment settings and never use a `VITE_` prefix.

CORS only controls browser access. It does not authenticate requests or prevent direct calls to the API.

## Follow-up: fix a deployed search request returning 403

**User:** Search works locally but the deployed browser request gets a 403. Check the CORS path and give me the first settings to compare.

**Assistant:** Compare the browser’s exact `Origin` with Render’s comma-separated `CORS_ORIGINS` values, including the scheme and hostname. Then check `ALLOW_VERCEL_PREVIEWS`: when enabled, the current code accepts any matching `*.vercel.app` origin, so a project-specific allowlist is tighter. CORS does not authenticate direct API calls.

## Data flow and code reference

The backend loads the exact allowed origins from `CORS_ORIGINS`. Each browser request’s `Origin` is checked against that list; the optional preview rule is a separate condition in `backend/src/server.js`.

```js
const configuredOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean)
  : defaultOrigins;

if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
  callback(null, true);
  return;
}
if (config.allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
  callback(null, true);
  return;
}
callback(new Error(`CORS origin not allowed: ${origin}`));
```


