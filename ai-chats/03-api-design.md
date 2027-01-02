# FileSure API Design

## Prompt

The FileSure UI talks to an Express REST API for search, suggestions, filters, and company details. Review the endpoint boundaries and response shapes for a small company-search product. Recommend changes only where they improve consistency or make the frontend easier to maintain; do not edit files.

## Assistant response

The endpoint boundaries are sensible for this product: search, autocomplete, filter metadata, and company detail are separate. The frontend uses those paths directly, and the detail route’s `{ company, related }` shape matches its modal.

I’d make three small consistency improvements:

- **Standardize the filter names.** Search accepts singular query parameters such as `state` and `status`, but returns them as `filters.states` and `filters.statuses`. Either is workable, but documenting that conversion—or returning the same names the client sends—would reduce frontend mapping and confusion. The accepted filter fields also include `minCapital` and `maxCapital`, which aren’t listed in the README endpoint description. See [companies.js](/C:/Users/divya/Desktop/fileshure/backend/src/routes/companies.js), [filterEngine.js](/C:/Users/divya/Desktop/fileshure/backend/src/services/filterEngine.js), and [README.md](/C:/Users/divya/Desktop/fileshure/README.md).

- **Choose one autocomplete response shape.** `/suggest` returns `{ query, suggestions }`, while `SearchService.suggest()` already returns the suggestions array. The wrapper is useful for echoing the query, but if the client does not use that value, returning just the array would make the endpoint simpler to consume. If the wrapper stays, document it as the endpoint’s response contract. See [companies.js](/C:/Users/divya/Desktop/fileshure/backend/src/routes/companies.js) and [companies.js](/C:/Users/divya/Desktop/fileshure/frontend/src/api/companies.js).

- **Keep the search alias only if it serves a caller.** `/api/companies` and `/api/companies/search` currently return the same shape. The frontend uses `/search`; keeping both is fine for compatibility, but otherwise one documented path is easier to maintain.

I’d leave pagination and diagnostics nested in the search response: the UI consumes both, and their separation from `results` is clear. The detail lookup’s `{ error, company_number }` 404 and the global handler’s `{ error, path }` 404 serve different cases, so I wouldn’t change them absent a frontend need.

## Follow-up: connect the UI to the API contract

**User:** Wire the search and detail interactions to the existing REST endpoints. Check the request and response shapes before changing the UI.

**Assistant:** The API helper already requests `/api/companies/search`, and the Express route returns the `SearchService` response as JSON. The detail route takes a CIN and responds with `{ company, related }`; a missing CIN returns a JSON 404. Keep those shapes consistent with the components that consume them.

## Data flow and code reference

The frontend API helper calls the Express router; the route delegates to the shared search service and returns its response. Company details use the CIN route and return a 404 when the service has no record.

```js
// backend/src/routes/companies.js
router.get('/search', (req, res) => {
  const result = searchService.search(req.query);
  res.json(result);
});

router.get('/:companyNumber', (req, res) => {
  const found = searchService.getCompanyByNumber(req.params.companyNumber);
  if (!found) {
    res.status(404).json({
      error: 'Company not found',
      company_number: req.params.companyNumber,
    });
    return;
  }
  res.json(found);
});
```


