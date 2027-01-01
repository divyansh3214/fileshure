import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Calendar,
  Check,
  Copy,
  History,
  IndianRupee,
  MapPin,
  SearchX,
} from 'lucide-react';
import {
  formatDate,
  formatInrCompact,
  formatInrExact,
  getCompanyAge,
  getEntityType,
  getHighlightParts,
  getMatchTierStyle,
  getStatusStyle,
} from '../utils/format.js';

function HighlightedText({ text, query }) {
  const parts = getHighlightParts(text, query);
  return (
    <>
      {parts.map((part, idx) =>
        part.match ? (
          <mark
            key={idx}
            className="rounded-xs bg-indigo-100 px-0.5 text-indigo-950 dark:bg-indigo-500/35 dark:text-indigo-100"
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        )
      )}
    </>
  );
}

function CopyCinButton({ cin, onCopied }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(cin);
      setCopied(true);
      onCopied?.(`Copied CIN ${cin}`);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard API may fail outside HTTPS
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied CIN' : 'Copy CIN'}
      aria-label={`Copy CIN ${cin}`}
      className="rounded p-1 text-slate-400 transition hover:bg-slate-200/80 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

function BookmarkButton({ company, isSaved, onToggleSave }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggleSave(company);
      }}
      title={isSaved ? 'Remove from watchlist' : 'Save to watchlist'}
      aria-label={isSaved ? `Remove ${company.name} from saved` : `Save ${company.name}`}
      aria-pressed={isSaved}
      className={`rounded-lg p-1.5 transition ${
        isSaved
          ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300 dark:hover:bg-indigo-500/30'
          : 'text-slate-300 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300'
      }`}
    >
      <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
    </button>
  );
}

function SortIcon({ active, dir }) {
  if (!active) return null;
  return dir === 'asc' ? (
    <ArrowUp className="inline h-3 w-3 text-indigo-600 dark:text-indigo-400" />
  ) : (
    <ArrowDown className="inline h-3 w-3 text-indigo-600 dark:text-indigo-400" />
  );
}

export default function ResultsList({
  results,
  query,
  searchMeta,
  viewMode,
  sortMode,
  onSortChange,
  isLoading,
  error,
  savedIds,
  onToggleSave,
  onSelectCompany,
  onCopied,
  onClearAll,
  onClearFiltersOnly,
  onTryExample,
}) {
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center dark:border-rose-500/30 dark:bg-rose-500/10">
        <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
          Unable to load companies
        </p>
        <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">{error}</p>
        <button
          type="button"
          onClick={onClearAll}
          className="mt-4 inline-flex items-center rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-800"
        >
          Retry registry search
        </button>
      </div>
    );
  }

  if (isLoading && results.length === 0) {
    return viewMode === 'grid' ? (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
    ) : (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 7 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-2">
                <div className="h-4 w-60 animate-pulse rounded bg-slate-200 sm:w-72 dark:bg-slate-800" />
                <div className="h-3 w-36 animate-pulse rounded bg-slate-100 sm:w-44 dark:bg-slate-800/60" />
              </div>
              <div className="hidden h-5 w-24 animate-pulse rounded-full bg-slate-100 sm:block dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (results.length === 0) {
    const isInvalid = Boolean(searchMeta?.query?.invalidQuery);
    const isUnmatchedCin = Boolean(searchMeta?.diagnostics?.unmatchedCin);
    const totalUnfiltered = searchMeta?.diagnostics?.totalIgnoringFilters;
    const truncatedLabel =
      query && query.trim().length > 48
        ? `${query.trim().slice(0, 48)}…`
        : query?.trim();

    let heading = 'No matching companies found';
    let body = truncatedLabel
      ? `We couldn't find any registered company matching “${truncatedLabel}”. Check the spelling or try a shorter name.`
      : 'No companies match the selected filters.';

    if (isInvalid) {
      heading = 'Enter a company name or CIN';
      body = `“${truncatedLabel}” contains only symbols or punctuation. Try letters or digits like “Bluepeak” or “U91543WB1991PTC100411”.`;
    } else if (isUnmatchedCin) {
      heading = 'CIN not found in registry';
      body = `No record matched “${truncatedLabel}”. Verify the 21-character CIN format (e.g. U91543WB1991PTC100411) or search by company name.`;
    } else if (totalUnfiltered > 0) {
      heading = 'No matches with current filters';
      body = `No results matched your selected state or status filter, but ${totalUnfiltered} ${
        totalUnfiltered === 1 ? 'match exists' : 'matches exist'
      } across the full registry.`;
    }

    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center sm:px-8 dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <SearchX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
          {heading}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md break-words text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-400">
          {body}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {totalUnfiltered > 0 && onClearFiltersOnly && (
            <button
              type="button"
              onClick={onClearFiltersOnly}
              className="inline-flex min-h-[38px] items-center rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
            >
              Show all {totalUnfiltered} {totalUnfiltered === 1 ? 'match' : 'matches'}
            </button>
          )}
          <button
            type="button"
            onClick={onClearAll}
            className={`inline-flex min-h-[38px] items-center rounded-xl px-4 py-2 text-xs font-semibold transition ${
              totalUnfiltered > 0
                ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                : 'bg-indigo-700 text-white shadow-sm hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500'
            }`}
          >
            Reset search &amp; filters
          </button>
        </div>

        {onTryExample && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>Or try:</span>
            {['Bluepeak', 'Everline Foods Pvt Ltd', 'U91543WB1991PTC100411'].map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => onTryExample(example)}
                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition hover:border-indigo-300 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {example}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const showMatchColumn = results.some((r) => r.match !== null);

  const toggleHeaderSort = (field) => {
    if (field === 'name') {
      onSortChange(sortMode === 'name_asc' ? 'name_desc' : 'name_asc');
    } else if (field === 'capital') {
      onSortChange(sortMode === 'capital_desc' ? 'capital_asc' : 'capital_desc');
    } else if (field === 'incorporated') {
      onSortChange(
        sortMode === 'incorporated_desc' ? 'incorporated_asc' : 'incorporated_desc'
      );
    }
  };

  if (viewMode === 'grid') {
    return (
      <div
        className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${
          isLoading ? 'opacity-65' : 'opacity-100'
        }`}
      >
        {results.map((company) => {
          const statusStyle = getStatusStyle(company.status);
          const matchStyle = company.match ? getMatchTierStyle(company.match.tier) : null;
          const matchedOldName = company.match?.field === 'old_name';
          const isSaved = savedIds.has(company.company_number);
          const age = getCompanyAge(company.incorporated);

          return (
            <article
              key={company.company_number}
              onClick={() => onSelectCompany(company)}
              className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-950/5 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50 dark:hover:shadow-black/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusStyle.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                      {company.status}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {getEntityType(company.company_number)}
                    </span>
                  </div>
                  <BookmarkButton
                    company={company}
                    isSaved={isSaved}
                    onToggleSave={onToggleSave}
                  />
                </div>

                <h3 className="mt-3 text-sm font-semibold leading-snug text-slate-900 transition group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                  <HighlightedText text={company.name} query={query} />
                </h3>

                {company.old_name && (
                  <div
                    className={`mt-2 inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] ${
                      matchedOldName
                        ? 'bg-cyan-50 font-medium text-cyan-800 ring-1 ring-inset ring-cyan-600/20 dark:bg-cyan-500/15 dark:text-cyan-200 dark:ring-cyan-400/25'
                        : 'bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400'
                    }`}
                  >
                    <History className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Formerly: <HighlightedText text={company.old_name} query={query} />
                    </span>
                  </div>
                )}

                <div className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{company.company_number}</span>
                  <CopyCinButton cin={company.company_number} onCopied={onCopied} />
                </div>
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      <MapPin className="h-3 w-3" /> State
                    </p>
                    <p className="mt-0.5 truncate font-medium text-slate-800 dark:text-slate-200">
                      {company.state}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      <Calendar className="h-3 w-3" /> Inc.
                    </p>
                    <p
                      className="mt-0.5 truncate font-medium text-slate-800 tabular-nums dark:text-slate-200"
                      title={formatDate(company.incorporated)}
                    >
                      {company.incorporated.slice(0, 4)}
                      {age ? <span className="ml-1 text-[10px] text-slate-400">({age})</span> : null}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="flex items-center justify-end gap-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      <IndianRupee className="h-3 w-3" /> Capital
                    </p>
                    <p
                      className="mt-0.5 font-semibold text-slate-900 tabular-nums dark:text-white"
                      title={formatInrExact(company.paid_up_capital_inr)}
                    >
                      {formatInrCompact(company.paid_up_capital_inr)}
                    </p>
                  </div>
                </div>

                {company.match && matchStyle && (
                  <div className="flex items-center gap-2">
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset tabular-nums ${matchStyle.className}`}
                    >
                      {matchStyle.label} · {Math.round(company.match.score)}
                    </span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${matchStyle.meter}`}
                        style={{ width: `${Math.min(100, Math.max(8, company.match.score))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition-opacity dark:border-slate-800 dark:bg-slate-900 ${
        isLoading ? 'opacity-65' : 'opacity-100'
      }`}
    >
      {/* Desktop Sortable Table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-800">
          <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th scope="col" className="w-10 px-3 py-3.5 text-center">
                <span className="sr-only">Save</span>
              </th>
              <th scope="col" className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleHeaderSort('name')}
                  className="inline-flex items-center gap-1 uppercase transition hover:text-slate-900 dark:hover:text-white"
                >
                  Company
                  <SortIcon
                    active={sortMode === 'name_asc' || sortMode === 'name_desc'}
                    dir={sortMode === 'name_asc' ? 'asc' : 'desc'}
                  />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5">
                CIN
              </th>
              <th scope="col" className="px-4 py-3.5">
                State
              </th>
              <th scope="col" className="px-4 py-3.5">
                Status
              </th>
              <th scope="col" className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => toggleHeaderSort('incorporated')}
                  className="inline-flex items-center gap-1 uppercase transition hover:text-slate-900 dark:hover:text-white"
                >
                  Incorporated
                  <SortIcon
                    active={sortMode === 'incorporated_asc' || sortMode === 'incorporated_desc'}
                    dir={sortMode === 'incorporated_asc' ? 'asc' : 'desc'}
                  />
                </button>
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => toggleHeaderSort('capital')}
                  className="inline-flex items-center gap-1 uppercase transition hover:text-slate-900 dark:hover:text-white"
                >
                  Paid-up Capital
                  <SortIcon
                    active={sortMode === 'capital_asc' || sortMode === 'capital_desc'}
                    dir={sortMode === 'capital_asc' ? 'asc' : 'desc'}
                  />
                </button>
              </th>
              {showMatchColumn && (
                <th scope="col" className="px-4 py-3.5 text-right">
                  Relevance
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {results.map((company) => {
              const statusStyle = getStatusStyle(company.status);
              const matchStyle = company.match ? getMatchTierStyle(company.match.tier) : null;
              const matchedOldName = company.match?.field === 'old_name';
              const isSaved = savedIds.has(company.company_number);

              return (
                <tr
                  key={company.company_number}
                  onClick={() => onSelectCompany(company)}
                  className="group cursor-pointer transition hover:bg-indigo-50/45 dark:hover:bg-indigo-500/8"
                >
                  <td className="px-3 py-3.5 text-center">
                    <BookmarkButton
                      company={company}
                      isSaved={isSaved}
                      onToggleSave={onToggleSave}
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 transition group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                        <HighlightedText text={company.name} query={query} />
                      </span>
                    </div>
                    {company.old_name && (
                      <div
                        className={`mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs ${
                          matchedOldName
                            ? 'bg-cyan-50 font-medium text-cyan-800 ring-1 ring-inset ring-cyan-600/20 dark:bg-cyan-500/15 dark:text-cyan-200 dark:ring-cyan-400/25'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <History className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          Formerly: <HighlightedText text={company.old_name} query={query} />
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <div className="inline-flex items-center gap-1 font-mono text-xs text-slate-600 dark:text-slate-400">
                      <span>{company.company_number}</span>
                      <CopyCinButton cin={company.company_number} onCopied={onCopied} />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-700 dark:text-slate-300">
                    {company.state}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyle.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                      {company.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                    {formatDate(company.incorporated)}
                  </td>
                  <td
                    className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums dark:text-slate-100"
                    title={formatInrExact(company.paid_up_capital_inr)}
                  >
                    {formatInrCompact(company.paid_up_capital_inr)}
                  </td>
                  {showMatchColumn && (
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      {company.match && matchStyle && (
                        <div className="inline-flex w-24 flex-col items-end gap-1">
                          <span
                            title={company.match.reason}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset tabular-nums ${matchStyle.className}`}
                          >
                            {matchStyle.label} · {Math.round(company.match.score)}
                          </span>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full ${matchStyle.meter}`}
                              style={{ width: `${Math.min(100, Math.max(8, company.match.score))}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <ul className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
        {results.map((company) => {
          const statusStyle = getStatusStyle(company.status);
          const matchStyle = company.match ? getMatchTierStyle(company.match.tier) : null;
          const matchedOldName = company.match?.field === 'old_name';
          const isSaved = savedIds.has(company.company_number);

          return (
            <li key={company.company_number} className="relative">
              <div
                onClick={() => onSelectCompany(company)}
                className="cursor-pointer px-4 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    <HighlightedText text={company.name} query={query} />
                  </p>
                  <BookmarkButton
                    company={company}
                    isSaved={isSaved}
                    onToggleSave={onToggleSave}
                  />
                </div>

                {company.old_name && (
                  <p
                    className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs ${
                      matchedOldName
                        ? 'bg-cyan-50 text-cyan-800 dark:bg-cyan-500/15 dark:text-cyan-200'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <History className="h-3 w-3 shrink-0" />
                    Formerly: {company.old_name}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-mono text-[11px]">{company.company_number}</span>
                  <span>{company.state}</span>
                  <span className="font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                    {formatInrCompact(company.paid_up_capital_inr)}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusStyle.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                    {company.status}
                  </span>
                  {company.match && matchStyle ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset tabular-nums ${matchStyle.className}`}
                    >
                      {matchStyle.label} · {Math.round(company.match.score)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      Inc. {formatDate(company.incorporated)}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
