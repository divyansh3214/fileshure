# Vercel Frontend Deployment

## Prompt

The FileSure frontend is a Vite SPA in the frontend directory and is deployed on Vercel with a Render API URL supplied as VITE_API_URL. Review the build and SPA rewrite setup, then give me a concise checklist for future deploys and environment-variable changes. Do not edit files.

## Assistant response

## Deploy checklist

- Deploy the backend on Render from the `backend` root directory. The blueprint uses `npm install`, `npm start`, and `/api/health` as the health check.
- Set Render’s `CORS_ORIGINS` to the production Vercel origin. `ALLOW_VERCEL_PREVIEWS=true` is already in `render.yaml`; keep it enabled if preview deployments need API access.
- In Vercel, use the repository root configuration or set the project root to `frontend`. The root `vercel.json` builds with `npm run build --prefix frontend` and publishes `frontend/dist`; the frontend config has the usual Vite build defaults. Keep the chosen project settings aligned with the config Vercel uses.
- Set Vercel’s `VITE_API_URL` to the Render service’s base URL, without a trailing slash. It is baked into the frontend at build time, so redeploy after changing it.
- Verify `/api/health` on Render, then check the deployed frontend’s API-backed search and a nested page refresh to confirm the SPA rewrite works.

For local development, leave `VITE_API_URL` empty: Vite proxies `/api` to `http://localhost:5000`. The rewrite rules send all paths to `index.html`; if adding serverless API routes on Vercel later, review that catch-all rewrite so it does not intercept them.

## Follow-up: check whether the deployed frontend can reach the API

**User:** Check the current frontend deployment wiring. If the page loads but search fails, tell me which build setting and request path to inspect first.

**Assistant:** The browser request is built in `frontend/src/api/companies.js`. Check that Vercel’s `VITE_API_URL` points to the Render API base URL without a trailing slash, then redeploy because Vite embeds the value at build time. Also verify the backend allows the deployed Vercel origin through CORS.

## Data flow and code reference

Vite reads `VITE_API_URL` at build time. The API module appends the search path and query parameters, while the Vercel config publishes the built SPA and rewrites browser routes to its entry point.

```js
// frontend/src/api/companies.js
const rawBaseUrl = import.meta.env.VITE_API_URL || '';
const API_BASE = rawBaseUrl.replace(/\/+$/, '');

export function searchCompanies(params, signal) {
  return fetchJson(buildUrl('/api/companies/search', params), { signal });
}
```

```json
// vercel.json
{
  "installCommand": "npm install --prefix frontend",
  "buildCommand": "npm run build --prefix frontend",
  "outputDirectory": "frontend/dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```


