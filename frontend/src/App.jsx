import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchFilters, searchCompanies } from './api/companies.js';
import { exportCompaniesToCsv } from './utils/format.js';
import Header from './components/Header.jsx';
import HeroSearch from './components/HeroSearch.jsx';
import StatsStrip from './components/StatsStrip.jsx';
import PipelineVisualizer from './components/PipelineVisualizer.jsx';
import FilterBar from './components/FilterBar.jsx';
import SearchDiagnostics from './components/SearchDiagnostics.jsx';
import ResultsList from './components/ResultsList.jsx';
import Pagination from './components/Pagination.jsx';
import CompanyDetailModal from './components/CompanyDetailModal.jsx';
import SavedDrawer from './components/SavedDrawer.jsx';
import Toast from './components/Toast.jsx';

const STORAGE_KEYS = {
  theme: 'fileshure_theme',
  saved: 'fileshure_saved_companies',
  recent: 'fileshure_recent_searches',
  viewMode: 'fileshure_view_mode',
};

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [theme, setTheme] = useState(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );
  const [viewMode, setViewMode] = useState(() => readJsonStorage(STORAGE_KEYS.viewMode, 'table'));
  const [showPipeline, setShowPipeline] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);

  const [savedCompanies, setSavedCompanies] = useState(() =>
    readJsonStorage(STORAGE_KEYS.saved, [])
  );
  const [recentSearches, setRecentSearches] = useState(() =>
    readJsonStorage(STORAGE_KEYS.recent, [])
  );

  const [queryInput, setQueryInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [hasOldNameOnly, setHasOldNameOnly] = useState(false);
  const [sortMode, setSortMode] = useState('capital_desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [availableFilters, setAvailableFilters] = useState(null);
  const [searchResponse, setSearchResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2200);
  }, []);

  // Sync theme class + persistence
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedCompanies));
    } catch {
      // ignore
    }
  }, [savedCompanies]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentSearches));
    } catch {
      // ignore
    }
  }, [recentSearches]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.viewMode, JSON.stringify(viewMode));
    } catch {
      // ignore
    }
  }, [viewMode]);

  const savedIds = useMemo(
    () => new Set(savedCompanies.map((c) => c.company_number)),
    [savedCompanies]
  );

  const recordRecentSearch = useCallback((term) => {
    const clean = String(term || '').trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6));
  }, []);

  const handleToggleSave = useCallback(
    (company) => {
      setSavedCompanies((prev) => {
        const exists = prev.some((c) => c.company_number === company.company_number);
        if (exists) {
          showToast('Removed from watchlist');
          return prev.filter((c) => c.company_number !== company.company_number);
        }
        showToast('Saved to watchlist');
        return [company, ...prev];
      });
    },
    [showToast]
  );

  // Debounce user typing for instant, flicker-free search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 180);
    return () => clearTimeout(timer);
  }, [queryInput]);

  // Switch default sort automatically when toggling between search and browse mode
  useEffect(() => {
    const hasText = debouncedQuery.trim().length > 0;
    setSortMode((prev) => {
      if (hasText && prev === 'capital_desc') return 'relevance';
      if (!hasText && prev === 'relevance') return 'capital_desc';
      return prev;
    });
  }, [debouncedQuery]);

  // Load filter facets & summary once
  useEffect(() => {
    const controller = new AbortController();
    fetchFilters(controller.signal)
      .then((data) => setAvailableFilters(data))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to fetch filters:', err);
        }
      });
    return () => controller.abort();
  }, []);

  // Execute REST search
  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    searchCompanies(
      {
        q: debouncedQuery.trim(),
        state: selectedState,
        status: selectedStatus,
        hasOldName: hasOldNameOnly ? 'true' : '',
        sort: sortMode,
        page,
        limit,
      },
      controller.signal
    )
      .then((data) => {
        setSearchResponse(data);
        setIsLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Failed to reach search API');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, selectedState, selectedStatus, hasOldNameOnly, sortMode, page, limit]);

  const handleSubmitQuery = (term) => {
    setQueryInput(term);
    setDebouncedQuery(term);
    setPage(1);
    recordRecentSearch(term);
  };

  const handleClearAll = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setSelectedState('');
    setSelectedStatus('');
    setHasOldNameOnly(false);
    setSortMode('capital_desc');
    setPage(1);
  };

  const handleResetFilters = () => {
    setSelectedState('');
    setSelectedStatus('');
    setHasOldNameOnly(false);
    setPage(1);
  };

  const handleExportVisibleCsv = () => {
    const rows = searchResponse?.results || [];
    if (rows.length === 0) return;
    exportCompaniesToCsv(
      rows,
      debouncedQuery.trim()
        ? `filesure-search-${debouncedQuery.trim().slice(0, 32).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
        : 'filesure-companies.csv'
    );
    showToast(`Exported ${rows.length} companies to CSV`);
  };

  const handleExportSavedCsv = () => {
    if (savedCompanies.length === 0) return;
    exportCompaniesToCsv(savedCompanies, 'filesure-watchlist.csv');
    showToast(`Exported ${savedCompanies.length} saved companies`);
  };

  const hasQuery = debouncedQuery.trim().length > 0;

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f8fafc] transition-colors duration-200 dark:bg-slate-950">
      <Header
        summary={availableFilters?.summary}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        savedCount={savedCompanies.length}
        onOpenSaved={() => setSavedOpen(true)}
        showPipeline={showPipeline}
        onTogglePipeline={() => setShowPipeline((prev) => !prev)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3.5 py-5 sm:space-y-5 sm:px-6 sm:py-6 lg:px-8">
        <HeroSearch
          value={queryInput}
          onChange={setQueryInput}
          onSubmitQuery={handleSubmitQuery}
          onClear={() => {
            setQueryInput('');
            setDebouncedQuery('');
            setPage(1);
          }}
          isLoading={isLoading}
          onSelectSuggestion={(item) => {
            recordRecentSearch(item.name);
            setSelectedCompany(item);
          }}
          recentSearches={recentSearches}
          onClearRecent={() => setRecentSearches([])}
        />

        <PipelineVisualizer data={searchResponse} visible={showPipeline} />

        <FilterBar
          availableFilters={availableFilters}
          selectedState={selectedState}
          selectedStatus={selectedStatus}
          hasOldNameOnly={hasOldNameOnly}
          sortMode={sortMode}
          viewMode={viewMode}
          hasQuery={hasQuery}
          canExport={(searchResponse?.results?.length || 0) > 0}
          onStateChange={(value) => {
            setSelectedState(value);
            setPage(1);
          }}
          onStatusChange={(value) => {
            setSelectedStatus(value);
            setPage(1);
          }}
          onHasOldNameChange={(value) => {
            setHasOldNameOnly(value);
            setPage(1);
          }}
          onSortChange={(value) => {
            setSortMode(value);
            setPage(1);
          }}
          onViewModeChange={setViewMode}
          onExportCsv={handleExportVisibleCsv}
          onResetFilters={handleResetFilters}
        />

        <SearchDiagnostics
          data={searchResponse}
          onApplySuggestion={handleSubmitQuery}
        />

        <ResultsList
          results={searchResponse?.results || []}
          query={debouncedQuery}
          searchMeta={searchResponse}
          viewMode={viewMode}
          sortMode={sortMode}
          onSortChange={(nextSort) => {
            setSortMode(nextSort);
            setPage(1);
          }}
          isLoading={isLoading}
          error={error}
          savedIds={savedIds}
          onToggleSave={handleToggleSave}
          onSelectCompany={setSelectedCompany}
          onCopied={showToast}
          onClearAll={handleClearAll}
          onClearFiltersOnly={handleResetFilters}
          onTryExample={handleSubmitQuery}
        />

        <Pagination
          pagination={searchResponse?.pagination}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            window.scrollTo({ top: 180, behavior: 'smooth' });
          }}
          onLimitChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />

        <div className="pt-2">
          <StatsStrip
            availableFilters={availableFilters}
            selectedStatus={selectedStatus}
            hasOldNameOnly={hasOldNameOnly}
            onStatusClick={(status) => {
              setSelectedStatus(status);
              setPage(1);
              window.scrollTo({ top: 200, behavior: 'smooth' });
            }}
            onToggleRenamed={() => {
              setHasOldNameOnly((prev) => !prev);
              setPage(1);
              window.scrollTo({ top: 200, behavior: 'smooth' });
            }}
          />
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/80 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">FileSure</span>{' '}
        · Corporate Registry Search for Chartered Accountants, Lawyers &amp; Business Owners ·{' '}
        <span className="text-slate-400 dark:text-slate-500">Demo dataset (600 Indian companies)</span>
      </footer>

      <CompanyDetailModal
        company={selectedCompany}
        isSaved={selectedCompany ? savedIds.has(selectedCompany.company_number) : false}
        onToggleSave={handleToggleSave}
        onCopied={showToast}
        onClose={() => setSelectedCompany(null)}
        onSelectCompany={setSelectedCompany}
      />

      <SavedDrawer
        isOpen={savedOpen}
        savedCompanies={savedCompanies}
        onClose={() => setSavedOpen(false)}
        onSelectCompany={setSelectedCompany}
        onRemoveCompany={handleToggleSave}
        onClearAll={() => {
          setSavedCompanies([]);
          showToast('Cleared watchlist');
        }}
        onExportSaved={handleExportSavedCsv}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
