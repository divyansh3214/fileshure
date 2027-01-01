import { Building2, CheckCircle2, History, MapPinned } from 'lucide-react';
import { getStatusStyle } from '../utils/format.js';

export default function StatsStrip({
  availableFilters,
  selectedStatus,
  hasOldNameOnly,
  onStatusClick,
  onToggleRenamed,
}) {
  const summary = availableFilters?.summary;
  const statuses = availableFilters?.statuses || [];
  const states = availableFilters?.states || [];

  if (!summary) {
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    );
  }

  const total = summary.totalCompanies || 0;
  const activePct = total > 0 ? ((summary.activeCompanies / total) * 100).toFixed(1) : '0';
  const earliestYear = summary.earliestIncorporated?.slice(0, 4) || '';
  const latestYear = summary.latestIncorporated?.slice(0, 4) || '';

  return (
    <section aria-label="Registry overview" className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Companies
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {total.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Inc. {earliestYear} – {latestYear}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onStatusClick(selectedStatus === 'Active' ? '' : 'Active')}
          className={`rounded-2xl border p-4 text-left shadow-xs transition ${
            selectedStatus === 'Active'
              ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 dark:border-emerald-500/60 dark:bg-emerald-500/10'
              : 'border-slate-200/80 bg-white hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Entities
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {summary.activeCompanies.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-300 tabular-nums">
            {activePct}% of registry · Click to filter
          </p>
        </button>

        <button
          type="button"
          onClick={onToggleRenamed}
          className={`rounded-2xl border p-4 text-left shadow-xs transition ${
            hasOldNameOnly
              ? 'border-cyan-500 bg-cyan-50/70 ring-1 ring-cyan-500/30 dark:border-cyan-500/60 dark:bg-cyan-500/10'
              : 'border-slate-200/80 bg-white hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-cyan-500/40'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Renamed Entities
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-300">
              <History className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {summary.renamedCompanies.toLocaleString('en-IN')}
          </p>
          <p className="mt-0.5 text-[11px] text-cyan-700 dark:text-cyan-300">
            Searchable by old name · Click to filter
          </p>
        </button>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-violet-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-500/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Registered States
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
              <MapPinned className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {states.length}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {statuses.length} lifecycle statuses
          </p>
        </div>
      </div>

      {/* Interactive Status Breakdown Micro-Bar */}
      {statuses.length > 0 && total > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Status Distribution
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {statuses.map((item) => {
                const st = getStatusStyle(item.value);
                const pct = ((item.count / total) * 100).toFixed(1);
                const isSelected = selectedStatus === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onStatusClick(isSelected ? '' : item.value)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${st.bar}`} />
                    <span className="font-medium">{item.value}</span>
                    <span className="opacity-70 tabular-nums">{pct}%</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {statuses.map((item) => {
              const st = getStatusStyle(item.value);
              const pct = (item.count / total) * 100;
              const dimmed = selectedStatus && selectedStatus !== item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onStatusClick(selectedStatus === item.value ? '' : item.value)}
                  style={{ width: `${pct}%` }}
                  title={`${item.value}: ${item.count} (${pct.toFixed(1)}%)`}
                  aria-label={`Filter by ${item.value} (${item.count})`}
                  className={`${st.bar} transition-all duration-200 hover:brightness-110 ${
                    dimmed ? 'opacity-25' : 'opacity-100'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
