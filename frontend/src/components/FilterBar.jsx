import {
  ArrowUpDown,
  Download,
  History,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { getStatusStyle } from '../utils/format.js';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance (ranked)' },
  { value: 'capital_desc', label: 'Capital: High → Low' },
  { value: 'capital_asc', label: 'Capital: Low → High' },
  { value: 'incorporated_desc', label: 'Newest incorporated' },
  { value: 'incorporated_asc', label: 'Oldest incorporated' },
  { value: 'name_asc', label: 'Name: A → Z' },
  { value: 'name_desc', label: 'Name: Z → A' },
];

export default function FilterBar({
  availableFilters,
  selectedState,
  selectedStatus,
  hasOldNameOnly,
  sortMode,
  viewMode,
  hasQuery,
  canExport,
  onStateChange,
  onStatusChange,
  onHasOldNameChange,
  onSortChange,
  onViewModeChange,
  onExportCsv,
  onResetFilters,
}) {
  const states = availableFilters?.states || [];
  const statuses = availableFilters?.statuses || [];
  const hasFilters = Boolean(selectedState || selectedStatus || hasOldNameOnly);

  return (
    <section
      aria-label="Filter and view controls"
      className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Row 1: Status quick pills + View toggle + Export */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 pr-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Status
          </span>
          <button
            type="button"
            onClick={() => onStatusChange('')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              selectedStatus === ''
                ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            All
          </button>
          {statuses.map((item) => {
            const active = selectedStatus === item.value;
            const st = getStatusStyle(item.value);
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onStatusChange(active ? '' : item.value)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? st.pillActive
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {!active && <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />}
                <span>{item.value}</span>
                <span className={`tabular-nums ${active ? 'opacity-85' : 'text-slate-400 dark:text-slate-500'}`}>
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              title="Table view"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-pressed={viewMode === 'grid'}
              title="Card grid view"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={!canExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10"
            title="Export visible results as CSV"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Row 2: State selector, Renamed toggle, Sort selector */}
      <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="filter-state">
            Filter by state
          </label>
          <select
            id="filter-state"
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:focus:bg-slate-900"
          >
            <option value="">All states ({states.length})</option>
            {states.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value} ({item.count})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onHasOldNameChange(!hasOldNameOnly)}
            aria-pressed={hasOldNameOnly}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              hasOldNameOnly
                ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-500/15 dark:text-cyan-200'
                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Renamed only</span>
          </button>

          {/* Active filter chips */}
          {selectedState && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              State: {selectedState}
              <button
                type="button"
                onClick={() => onStateChange('')}
                aria-label="Remove state filter"
                className="rounded-full p-0.5 hover:bg-indigo-200/60 dark:hover:bg-indigo-500/30"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}

          {hasFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Sort:
          </label>
          <select
            id="sort-select"
            value={sortMode}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:focus:bg-slate-900"
          >
            {SORT_OPTIONS.filter((opt) => hasQuery || opt.value !== 'relevance').map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
