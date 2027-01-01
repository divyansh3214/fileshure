import {
  ArrowRight,
  Database,
  Filter,
  Sparkles,
  TextSearch,
  Trophy,
  Zap,
} from 'lucide-react';

export default function PipelineVisualizer({ data, visible }) {
  if (!visible || !data) return null;

  const { query, filters, diagnostics, pagination } = data;
  const hasQuery = Boolean(query?.raw);
  const activeFilterCount =
    (filters.states?.length || 0) +
    (filters.statuses?.length || 0) +
    (filters.hasOldName !== null ? 1 : 0);

  const steps = [
    {
      icon: TextSearch,
      title: 'Query Processing',
      accent: 'text-indigo-600 bg-indigo-50 dark:text-indigo-300 dark:bg-indigo-500/15',
      value: hasQuery ? `"${query.normalized}"` : 'Browse mode',
      sub: hasQuery
        ? query.normalizations?.length
          ? query.normalizations.slice(0, 2).join(' · ')
          : 'ready for lookup'
        : 'no search text entered',
    },
    {
      icon: Filter,
      title: 'Filter Engine',
      accent: 'text-sky-600 bg-sky-50 dark:text-sky-300 dark:bg-sky-500/15',
      value:
        activeFilterCount > 0
          ? `${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`
          : 'Unfiltered',
      sub: `scanned ${diagnostics.scannedCount} of ${diagnostics.totalIndexed} rows`,
    },
    {
      icon: Database,
      title: 'SQLite + Fuse.js',
      accent: 'text-emerald-600 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-500/15',
      value: `${diagnostics.latencyMs} ms`,
      sub: hasQuery ? 'indexed + fuzzy recall' : 'sorted SQLite read',
    },
    {
      icon: Trophy,
      title: 'Ranking Engine',
      accent: 'text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-500/15',
      value: hasQuery
        ? `${diagnostics.tiers.exact}E · ${diagnostics.tiers.prefix}P · ${diagnostics.tiers.contains}C · ${diagnostics.tiers.fuzzy}F`
        : 'By capital / field',
      sub:
        diagnostics.oldNameMatches > 0
          ? `${diagnostics.oldNameMatches} via old name`
          : 'Exact → Prefix → Fuzzy',
    },
    {
      icon: Sparkles,
      title: 'Ranked Results',
      accent: 'text-violet-600 bg-violet-50 dark:text-violet-300 dark:bg-violet-500/15',
      value: `${pagination.total} matched`,
      sub: `page ${pagination.page} of ${pagination.totalPages}`,
    },
  ];

  return (
    <section
      aria-label="Live search architecture pipeline"
      className="rounded-2xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/60 via-white to-sky-50/50 p-4 shadow-xs dark:border-indigo-500/25 dark:from-indigo-950/35 dark:via-slate-900 dark:to-sky-950/25"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            How FileSure Ranked These Results
          </h3>
        </div>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          E=Exact · P=Prefix · C=Contains · F=Fuzzy
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <div key={step.title} className="relative flex items-stretch">
              <div className="flex flex-1 flex-col rounded-xl border border-slate-200/80 bg-white/90 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${step.accent}`}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {step.title}
                  </span>
                </div>
                <p className="mt-2 truncate font-mono text-xs font-semibold text-slate-900 dark:text-white" title={step.value}>
                  {step.value}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400" title={step.sub}>
                  {step.sub}
                </p>
              </div>
              {idx < steps.length - 1 && (
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 self-center text-indigo-300 lg:mx-0.5 lg:block dark:text-indigo-500/50"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
