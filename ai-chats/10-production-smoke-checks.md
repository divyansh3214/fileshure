# FileSure Production Smoke Checks

## Prompt

I’ve deployed FileSure’s Vite frontend to Vercel and its Node 22 Express API to Render. Create a short, repeatable production smoke-check plan for health, filters, current-name search, former-name search, CIN lookup, CORS, and Render cold starts. Keep it practical and do not edit files.

## Assistant response

## Production smoke check

Replace the base URLs below with your deployed Vercel and Render URLs. Run the checks after each deployment and after changes to search or CORS settings.

1. **Wake Render and check health.** Open `https://<render-service>.onrender.com/api/health`. Expect HTTP 200, `"status":"ok"`, the FileSure service name, and a nonzero `indexedCompanies` count. On Render’s free plan, the first request after idle may be slow; allow time for it to wake, then retry once before treating a timeout as a failure.

2. **Check filters and the live frontend.** Request `/api/companies/filters`; expect nonempty `states` and `statuses` arrays and a `summary.totalCompanies` count matching health. Open the Vercel app, apply a state and status filter, and confirm every displayed result matches both. Reset filters and confirm results return.

3. **Check current-name search.** Request `/api/companies/search?q=Bluepeak`. Expect results and a positive `pagination.total`. In the frontend, search the same term and confirm results load.

4. **Check former-name search.** Request `/api/companies/search?q=Everline%20Foods%20Private%20Limited`. Expect a result for **Quillon Agro India Private Limited**, with `old_name` set to `Everline Foods Pvt Ltd`; diagnostics should show an old-name match.

5. **Check CIN lookup.** Request `/api/companies/U91543WB1991PTC100411`. Expect HTTP 200 and a `company` record with that `company_number`. Also search that CIN through `/api/companies/search?q=U91543WB1991PTC100411`; expect it as the first result.

6. **Check CORS from the browser.** In the deployed Vercel app, run a search and verify the browser console has no CORS error. Optionally send an `OPTIONS` request to the search endpoint with `Origin: https://<your-app>.vercel.app` and confirm the response allows that origin. For a deliberate negative check, use an unrelated origin and confirm it is rejected (403). Render’s `CORS_ORIGINS` must include the production Vercel origin exactly.

7. **Check cold starts.** After the service has been idle, time the first health request and the next one. The first may be slow while Render wakes; the follow-up should be faster. Confirm the app’s first search still works after wake-up. If health stays unavailable after retrying, check Render logs for startup, database seeding, or health-check failures.

## Follow-up: run the production checks after a deploy

**User:** Check the deployed feature end to end after a release: health, filters, exact and former-name searches, CIN lookup, and browser CORS. Give me an order that helps isolate a failure.

**Assistant:** Start with `/api/health` to confirm the Render process and index are ready. Check `/api/companies/filters` next, then test current-name and former-name queries and a full CIN. Finish in the Vercel browser so CORS is exercised from the real frontend origin. If health is slow after idle, allow the free Render service to wake before diagnosing later API calls.

## Data flow and code reference

These PowerShell requests exercise the same health and search routes used by the checklist. Replace the API base URL with the deployed Render service URL.

```powershell
$api = 'https://<render-service>.onrender.com'

$health = Invoke-RestMethod "$api/api/health"
$search = Invoke-RestMethod "$api/api/companies/search?q=Everline%20Foods%20Pvt%20Ltd&page=1&limit=20"
$formerNameHit = $search.results | Where-Object { $_.old_name -eq 'Everline Foods Pvt Ltd' }

$health | Select-Object status, indexedCompanies
$formerNameHit | Select-Object name, old_name, company_number, match
```


