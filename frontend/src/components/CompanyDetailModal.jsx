import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  MapPin,
  Sparkles,
  X,
} from 'lucide-react';
import { fetchCompanyDetail } from '../api/companies.js';
import {
  formatDate,
  formatInrCompact,
  formatInrExact,
  getCompanyAge,
  getEntityType,
  getMatchTierStyle,
  getStatusStyle,
} from '../utils/format.js';

export default function CompanyDetailModal({
  company,
  isSaved,
  onToggleSave,
  onCopied,
  onClose,
  onSelectCompany,
}) {
  const dialogRef = useRef(null);
  const [fullCompany, setFullCompany] = useState(null);
  const [related, setRelated] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (company) {
      setFullCompany(company);
      if (!dialog.open) {
        dialog.showModal();
      }
      const controller = new AbortController();
      setLoadingRelated(true);
      fetchCompanyDetail(company.company_number, controller.signal)
        .then((data) => {
          if (data?.company) {
            setFullCompany((prev) => ({
              ...data.company,
              match: prev?.company_number === data.company.company_number ? prev.match : company.match,
            }));
          }
          setRelated(data.related || []);
        })
        .catch(() => setRelated([]))
        .finally(() => setLoadingRelated(false));
      return () => controller.abort();
    } else if (dialog.open) {
      dialog.close();
      setFullCompany(null);
    }
  }, [company]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  const displayCompany = fullCompany || company;

  const handleCopyCin = async () => {
    if (!displayCompany) return;
    try {
      await navigator.clipboard.writeText(displayCompany.company_number);
      setCopied(true);
      onCopied?.(`Copied CIN ${displayCompany.company_number}`);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const statusStyle = displayCompany ? getStatusStyle(displayCompany.status) : null;
  const matchStyle = displayCompany?.match ? getMatchTierStyle(displayCompany.match.tier) : null;
  const age = displayCompany ? getCompanyAge(displayCompany.incorporated) : null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      className="modal-dialog m-auto w-[min(94vw,660px)] overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      {displayCompany && (
        <div>
          {/* Gradient Header Band */}
          <div className="relative border-b border-slate-200 bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 px-6 py-5 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/40">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                    {displayCompany.status}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {getEntityType(displayCompany.company_number)}
                  </span>
                  {age && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/80 dark:text-slate-400 dark:ring-slate-700">
                      {age} old
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold leading-snug tracking-tight text-slate-900 sm:text-xl dark:text-white">
                  {displayCompany.name}
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                    {displayCompany.company_number}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyCin}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy CIN
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(displayCompany)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      isSaved
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close company details"
                className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
            {/* Ranking Explanation Card */}
            {displayCompany.match && matchStyle && (
              <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    Search Ranking Breakdown
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset tabular-nums ${matchStyle.className}`}
                  >
                    {matchStyle.label} · {Math.round(displayCompany.match.score)} / 100
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-900/70">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${matchStyle.meter}`}
                    style={{ width: `${Math.min(100, Math.max(8, displayCompany.match.score))}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-indigo-900/80 dark:text-indigo-200/80">
                  {displayCompany.match.reason}
                  {displayCompany.match.field === 'old_name' && ' (matched via historical name index)'}.
                </p>
              </div>
            )}

            {/* Metadata Grid */}
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  Registered State
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {displayCompany.state}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Incorporated
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {displayCompany.incorporated ? formatDate(displayCompany.incorporated) : 'Loading…'}
                </dd>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                  Paid-up Capital
                </dt>
                <dd className="mt-1 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                  {displayCompany.paid_up_capital_inr != null
                    ? formatInrCompact(displayCompany.paid_up_capital_inr)
                    : 'Loading…'}
                </dd>
                {displayCompany.paid_up_capital_inr != null && (
                  <dd className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatInrExact(displayCompany.paid_up_capital_inr)}
                  </dd>
                )}
              </div>
            </dl>

            {/* Name Change History Timeline */}
            {displayCompany.old_name && (
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4 dark:border-cyan-500/25 dark:bg-cyan-500/10">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-800 dark:text-cyan-300">
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  Name Change History
                </div>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                  <div className="flex-1 rounded-xl border border-cyan-200/80 bg-white/80 px-3 py-2 dark:border-cyan-500/20 dark:bg-slate-950/60">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Previous Name
                    </span>
                    <span className="text-sm text-slate-600 line-through decoration-slate-400 dark:text-slate-300">
                      {displayCompany.old_name}
                    </span>
                  </div>
                  <ArrowRight className="hidden h-4 w-4 shrink-0 text-cyan-500 sm:block" />
                  <div className="flex-1 rounded-xl border border-cyan-300 bg-white px-3 py-2 dark:border-cyan-400/30 dark:bg-slate-950">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-cyan-700 dark:text-cyan-300">
                      Current Name
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {displayCompany.name}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Related Entities */}
            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Related Entities
              </div>
              {loadingRelated ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                    />
                  ))}
                </div>
              ) : related.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No related companies found.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {related.map((item) => {
                    const relStyle = getStatusStyle(item.status);
                    return (
                      <li key={item.company_number}>
                        <button
                          type="button"
                          onClick={() => onSelectCompany(item)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-indigo-50/50 dark:hover:bg-slate-800/70"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {item.state} ·{' '}
                              <span className="font-mono text-[11px]">{item.company_number}</span>
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${relStyle.badge}`}
                          >
                            {item.status}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
