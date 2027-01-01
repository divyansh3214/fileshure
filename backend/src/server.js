import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { getDatabase, closeDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { SearchService } from './services/searchService.js';
import { createCompaniesRouter } from './routes/companies.js';

export function createApp(searchService) {
  const app = express();

  const corsOptions = {
    origin(origin, callback) {
      // Allow curl / server-to-server / same-origin requests with no Origin header
      if (!origin) {
        callback(null, true);
        return;
      }
      if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      if (config.allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS origin not allowed: ${origin}`));
    },
    methods: ['GET', 'OPTIONS'],
    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const filters = searchService.getFilters();
    res.json({
      status: 'ok',
      service: 'filesure-company-search-api',
      indexedCompanies: filters.summary.totalCompanies,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/companies', createCompaniesRouter(searchService));

  app.use((req, res) => {
    res.status(404).json({
      error: 'Endpoint not found',
      path: req.originalUrl,
    });
  });

  app.use((err, _req, res, _next) => {
    const status = err.message?.startsWith('CORS origin not allowed') ? 403 : 500;
    res.status(status).json({
      error: status === 403 ? err.message : 'Internal server error',
    });
  });

  return app;
}

function start() {
  const db = getDatabase();
  const seedResult = seedDatabase(db, config.csvPath);
  if (seedResult.seeded) {
    console.log(`Initialized SQLite database with ${seedResult.count} companies.`);
  } else {
    console.log(`Loaded existing SQLite database with ${seedResult.count} companies.`);
  }

  const searchService = new SearchService(db);
  const app = createApp(searchService);

  const server = app.listen(config.port, () => {
    console.log(`Company Search API listening on http://localhost:${config.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start();
