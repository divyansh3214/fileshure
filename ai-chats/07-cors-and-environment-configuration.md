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
