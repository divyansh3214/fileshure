# FileSure — Indian Company Search Engine

Full-stack company registry search application built with **React**, **Tailwind CSS**, **Node.js + Express**, **SQLite**, and **Fuse.js**, ready for deployment on **Vercel** (frontend) and **Render** (backend).

## Architecture

```
USER
  |
  v
React Frontend (Tailwind CSS + Vite)
  |  HTTP REST Request
  v
Backend API (Node.js + Express)
  |
  v
Search Service
  ├── Query Processing  (normalize text, expand abbreviations, detect CIN, match old names)
  └── Filter Engine     (parameterized SQLite filters: State, Status, Renamed only)
  |
  v
Ranking Engine
  ├── Tier 1: Exact match     (CIN, name, old_name, core name)
  ├── Tier 2: Prefix match    (CIN prefix, name prefix, old_name prefix)
  ├── Tier 3: Contains match  (multi-token & substring match)
  └── Tier 4: Fuzzy match     (Fuse.js typo-tolerant search)
  |
  v
Company Database (SQLite, seeded from backend/data/companies.csv)
  |
  v
Ranked Results → React UI (with live pipeline diagnostics & detail modal)
```

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 + Tailwind CSS v4 + Vite 6 |
| Backend | Node.js + Express 4 |
| Database | SQLite (`better-sqlite3`, auto-seeded on startup) |
| Fuzzy Search | Fuse.js 7 |
| API | REST |
| Deployment | Vercel (frontend) + Render (backend) |

## Project Structure

```
fileshure/
├── backend/
│   ├── data/
│   │   └── companies.csv               # 600-company seed dataset
│   ├── src/
│   │   ├── config.js                   # Env & CORS configuration
│   │   ├── db/
│   │   │   ├── database.js             # SQLite connection, schema & indexes
│   │   │   └── seed.js                 # Idempotent CSV -> SQLite seeder
│   │   ├── services/
│   │   │   ├── queryProcessor.js       # Normalization, abbreviations, core name & CIN detection
│   │   │   ├── filterEngine.js         # State/Status/old_name SQL filtering & facets
│   │   │   ├── rankingEngine.js        # Exact > Prefix > Contains > Fuzzy ranking engine
│   │   │   ├── searchService.js        # Search orchestration + Fuse.js index
│   │   │   └── searchService.test.js   # Automated unit/integration tests
│   │   ├── routes/
│   │   │   └── companies.js            # REST endpoints
│   │   └── server.js                   # Express app & auto-seed startup
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/companies.js            # REST client (supports VITE_API_URL)
│   │   ├── utils/format.js             # INR/date formatters, match badges & highlighting
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   ├── FilterBar.jsx
│   │   │   ├── SearchDiagnostics.jsx
│   │   │   ├── ResultsList.jsx
│   │   │   ├── CompanyDetailModal.jsx
│   │   │   └── Pagination.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vercel.json
│   ├── vite.config.js
│   └── package.json
├── render.yaml                         # Render blueprint for backend API
└── package.json                        # Root helper scripts
```

## Local Development

```bash
# 1. Install dependencies for both backend and frontend
npm run install:all

# 2. (Optional) Pre-seed SQLite database (also runs automatically on server start)
npm run seed

# 3. Start backend API (http://localhost:5000)
npm run dev:backend

# 4. In a second terminal, start frontend dev server (http://localhost:5173)
npm run dev:frontend
```

### Run Backend Tests

```bash
npm test --prefix backend
```

## REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & total indexed company count |
| `GET` | `/api/companies/filters` | Distinct states, statuses, counts, and database summary |
| `GET` | `/api/companies/search` | Search with `q`, `state`, `status`, `hasOldName`, `sort`, `page`, `limit` |
| `GET` | `/api/companies/suggest` | Lightweight autocomplete (`q`, `limit`) |
| `GET` | `/api/companies/:companyNumber` | Single company record + related entities |
| `GET` | `/api/companies` | Alias for `/api/companies/search` |

## Deployment (Render + Vercel)

### 1. Deploy Backend on Render
1. Push this repo to GitHub.
2. In Render, create a new **Blueprint** (auto-detects [render.yaml](render.yaml)) or a **Web Service**:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Set environment variable `CORS_ORIGINS` to your Vercel production URL (e.g. `https://your-app.vercel.app`).
   `ALLOW_VERCEL_PREVIEWS=true` is already enabled in `render.yaml` for preview deployments.
4. On boot, `server.js` automatically creates and seeds `backend/data/companies.db` from `companies.csv`.

### 2. Deploy Frontend on Vercel
1. Import the repo into Vercel.
2. Set **Root Directory** to `frontend` (Framework Preset: **Vite**).
3. Add environment variable:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com`
4. Deploy — [frontend/vercel.json](frontend/vercel.json) handles SPA routing rewrites.
