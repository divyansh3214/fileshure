import { Bookmark, Building2, Moon, Sun, Workflow } from 'lucide-react';

export default function Header({
  summary,
  theme,
  onToggleTheme,
  savedCount,
  onOpenSaved,
  showPipeline,
  onTogglePipeline,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="/"
          className="flex min-w-0 items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-800 text-white shadow-sm shadow-indigo-900/20 dark:bg-indigo-600">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-[17px]">
                FileSure
              </span>
              <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 sm:inline-block dark:bg-slate-800 dark:text-slate-300">
                filesure.in
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-slate-500 sm:block dark:text-slate-400">
              Corporate Registry Search &amp; Verification
            </p>
          </div>
        </a>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {summary?.totalCompanies != null && (
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20 lg:inline-flex dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              <span className="tabular-nums">
                {summary.totalCompanies.toLocaleString('en-IN')} companies
              </span>
            </span>
          )}

          <button
            type="button"
            onClick={onTogglePipeline}
            aria-pressed={showPipeline}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              showPipeline
                ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-400/60 dark:bg-indigo-500/15 dark:text-indigo-200'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
            title="Inspect live search ranking trace"
          >
            <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">How ranking works</span>
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Open saved watchlist"
            aria-label={`Open saved watchlist (${savedCount} saved)`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Saved</span>
            {savedCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-700 px-1 text-[10px] font-bold text-white tabular-nums dark:bg-indigo-500">
                {savedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
