import { Router } from 'express';

export function createCompaniesRouter(searchService) {
  const router = Router();

  // Filter options & aggregate database stats
  router.get('/filters', (_req, res) => {
    res.json(searchService.getFilters());
  });

  // Fast autocomplete suggestions
  router.get('/suggest', (req, res) => {
    const q = req.query.q || '';
    const limit = Number.parseInt(req.query.limit, 10) || 6;
    res.json({
      query: String(q).trim(),
      suggestions: searchService.suggest(q, limit),
    });
  });

  // Full search endpoint
  router.get('/search', (req, res) => {
    const result = searchService.search(req.query);
    res.json(result);
  });

  // REST alias for listing/filtering companies
  router.get('/', (req, res) => {
    const result = searchService.search(req.query);
    res.json(result);
  });

  // Single company lookup by CIN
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

  return router;
}
