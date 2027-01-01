import { useEffect, useRef } from 'react';
import { Bookmark, Download, Trash2, X } from 'lucide-react';
import { formatInrCompact, getStatusStyle } from '../utils/format.js';

export default function SavedDrawer({
  isOpen,
  savedCompanies,
  onClose,
  onSelectCompany,
  onRemoveCompany,
  onClearAll,
  onExportSaved,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      className="drawer-dialog my-0 ml-auto mr-0 h-screen max-h-screen w-[min(92vw,420px)] border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Bookmark className="h-4 w-4 fill-current" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Saved Watchlist
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {savedCompanies.length} bookmarked{' '}
                {savedCompanies.length === 1 ? 'company' : 'companies'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved watchlist"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {savedCompanies.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <Bookmark className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                No saved companies yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Click the bookmark icon on any company to pin it here for quick comparison or CSV
                export.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {savedCompanies.map((company) => {
                const st = getStatusStyle(company.status);
                return (
                  <li
                    key={company.company_number}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-indigo-500/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectCompany(company);
                        }}
                        className="min-w-0 text-left"
                      >
                        <p className="truncate text-sm font-semibold text-slate-900 hover:text-indigo-700 dark:text-white dark:hover:text-indigo-300">
                          {company.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {company.company_number}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveCompany(company)}
                        aria-label={`Remove ${company.name}`}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${st.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {company.status}
                      </span>
                      <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                        {company.state} · {formatInrCompact(company.paid_up_capital_inr)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {savedCompanies.length > 0 && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400"
            >
              Clear all
            </button>
            <button
              type="button"
              onClick={onExportSaved}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export Watchlist CSV
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
