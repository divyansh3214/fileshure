import { AlertCircle, Info, Sparkles, Zap } from 'lucide-react';

export default function SearchDiagnostics({ data, onApplySuggestion }) {
  if (!data) return null;

  const { query, diagnostics, pagination } = data;
  const { tiers, oldNameMatches, latencyMs, scannedCount, totalIndexed, didYouMean } = diagnostics;
  const hasQuery = Boolean(query?.raw);
  const displayNormalized =
    query?.normalized && query.normalized.length > 48
      ? `${query.normalized.slice(0, 48)}…`
      : query?.normalized;

  return (
    <div className="space-y-2.5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {pagination.total.toLocaleString('en-IN')}{' '}
            {pagination.total === 1 ? 'company' : 'companies'}
          </span>
          {!hasQuery && (
            <span className="text-slate-500 dark:text-slate-400">
              · Showing registry directory
            </span>
          )}
          {hasQuery && !query.invalidQuery && displayNormalized && (
            <span
              className="max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title={query.normalized}
            >
              matched: &ldquo;{displayNormalized}&rdquo;
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasQuery && !query.invalidQuery && (
            <>
              {tiers.exact > 0 && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15 tabular-nums dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/25">
                  {tiers.exact} exact
                </span>
              )}
              {tiers.prefix > 0 && (
                <span className="rounded-full bg-violet-50 px-2 py-0.5 font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/15 tabular-nums dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/25">
                  {tiers.prefix} prefix
                </span>
              )}
              {tiers.contains > 0 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-inset ring-slate-500/15 tabular-nums dark:bg-slate-700/60 dark:text-slate-200 dark:ring-slate-500/40">
                  {tiers.contains} contains
                </span>
              )}
              {tiers.fuzzy > 0 && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20 tabular-nums dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                  {tiers.fuzzy} fuzzy
                </span>
              )}
              {oldNameMatches > 0 && (
                <span className="rounded-full bg-cyan-50 px-2 py-0.5 font-semibold text-cyan-800 ring-1 ring-inset ring-cyan-600/20 tabular-nums dark:bg-cyan-500/15 dark:text-cyan-300 dark:ring-cyan-400/25">
                  {oldNameMatches} via former name
                </span>
              )}
            </>
          )}
          <span
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-medium text-slate-500 ring-1 ring-inset ring-slate-200 tabular-nums dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700"
            title={`Searched ${scannedCount} of ${totalIndexed} companies`}
          >
            <Zap className="h-3 w-3 text-emerald-500" aria-hidden="true" />
            {latencyMs} ms
          </span>
        </div>
      </div>

      {query?.queryTooShort && pagination.total > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2 text-xs text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
          <Info className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>Showing companies starting with &ldquo;{query.normalized.toUpperCase()}&rdquo;. Add one more letter to enable typo-tolerant matching.</span>
        </div>
      )}

      {query?.truncated && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Long query truncated from {query.originalLength} to {query.maxLength} characters by the search engine.</span>
        </div>
      )}

      {didYouMean && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>No exact match found. Showing closest matches — did you mean</span>
          <button
            type="button"
            onClick={() => onApplySuggestion(didYouMean)}
            className="font-bold text-indigo-800 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-950 dark:text-indigo-300 dark:decoration-indigo-500/60"
          >
            {didYouMean}
          </button>
          <span>?</span>
        </div>
      )}
    </div>
  );
}
