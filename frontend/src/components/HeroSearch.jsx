import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  CornerDownLeft,
  History,
  Loader2,
  Scissors,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { suggestCompanies } from '../api/companies.js';
import { getMatchTierStyle, getStatusStyle } from '../utils/format.js';

const MAX_DISPLAY_QUERY = 120;

const EXAMPLE_QUERIES = [
  { label: 'Udayan Healthcare Limited', hint: 'Exact name' },
  { label: 'Everline Foods Pvt Ltd', hint: 'Former name' },
  { label: 'Zephyrs Chemcials', hint: 'With typo' },
  { label: 'U91543WB1991PTC100411', hint: 'CIN' },
];

export default function HeroSearch({
  value,
  onChange,
  onSubmitQuery,
  onClear,
  isLoading,
  onSelectSuggestion,
  recentSearches,
  onClearRecent,
}) {
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const isOverLimit = value.trim().length > MAX_DISPLAY_QUERY;

  // Global `/` shortcut to focus search
  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch instant autocomplete suggestions while typing
  useEffect(() => {
    const trimmed = value.trim();
    if (!trimmed || trimmed.length < 2) {
      setSuggestions([]);
      setLoadingSuggest(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoadingSuggest(true);
      suggestCompanies(trimmed.slice(0, MAX_DISPLAY_QUERY), 6, controller.signal)
        .then((data) => {
          setSuggestions(data.suggestions || []);
          setActiveIndex(-1);
        })
        .catch((err) => {
          if (err.name !== 'AbortError') {
            setSuggestions([]);
          }
        })
        .finally(() => setLoadingSuggest(false));
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const showRecent = isOpen && value.trim().length < 2 && recentSearches.length > 0;
  const showSuggestions = isOpen && value.trim().length >= 2;
  const dropdownItems = showRecent ? recentSearches : suggestions;

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
      return;
    }
    if (event.key === 'ArrowDown' && (showSuggestions || showRecent) && dropdownItems.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % dropdownItems.length);
      return;
    }
    if (event.key === 'ArrowUp' && (showSuggestions || showRecent) && dropdownItems.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? dropdownItems.length - 1 : prev - 1));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex >= 0 && activeIndex < dropdownItems.length) {
        if (showRecent) {
          onSubmitQuery(dropdownItems[activeIndex]);
        } else {
          onSelectSuggestion(dropdownItems[activeIndex]);
        }
      } else if (value.trim()) {
        onSubmitQuery(value.trim());
      }
      setIsOpen(false);
    }
  };

  const handleTrimToFirstWords = () => {
    const trimmed = value
      .trim()
      .split(/\s+/)
      .slice(0, 4)
      .join(' ')
      .slice(0, MAX_DISPLAY_QUERY);
    onSubmitQuery(trimmed);
    inputRef.current?.focus();
  };

  return (
    <section
      aria-label="Company search"
      className="relative rounded-2xl border border-slate-200/90 bg-white px-4 py-6 shadow-xs sm:px-7 sm:py-7 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Subtle top architectural accent */}
      <div className="hero-glow pointer-events-none absolute inset-0 rounded-2xl opacity-70" aria-hidden="true" />

      <div className="relative mx-auto max-w-3xl">
        <div className="mb-4 text-center">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Verify any Indian company in seconds
          </h1>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600 dark:text-slate-400">
            Search by current name, former name, or 21-character CIN — abbreviations and spelling
            mistakes are handled automatically.
          </p>
        </div>

        {/* Search Input + Live Dropdown */}
        <div ref={containerRef} className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={showRecent || showSuggestions}
            aria-autocomplete="list"
            value={value}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Company name, former name, or CIN (e.g. Bluepeak, U91543...)"
            aria-label="Search company name, former name, or CIN"
            className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-20 text-sm text-slate-900 shadow-sm shadow-slate-900/5 transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-600/12 sm:text-[15px] dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-400/20"
          />

          <div className="absolute inset-y-0 right-0 flex items-center gap-1.5 pr-3">
            {value ? (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setSuggestions([]);
                  inputRef.current?.focus();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd
                className="hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500 sm:inline-block dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                title="Press / to focus search"
              >
                /
              </kbd>
            )}
          </div>

          {/* Autocomplete / Recent Dropdown */}
          {(showRecent || showSuggestions) && (
            <div className="animate-dropdown-in absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50">
              {showRecent && (
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />
                      Recent lookups
                    </span>
                    <button
                      type="button"
                      onClick={onClearRecent}
                      className="inline-flex items-center gap-1 font-medium normal-case tracking-normal text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  </div>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {recentSearches.map((term, idx) => (
                      <li key={term}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            onSubmitQuery(term);
                            setIsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm transition ${
                            idx === activeIndex
                              ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-200'
                              : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{term}</span>
                          </span>
                          <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {showSuggestions && (
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <span>Instant matches</span>
                    {loadingSuggest && (
                      <Loader2 className="h-3 w-3 animate-spin text-indigo-600 dark:text-indigo-400" />
                    )}
                  </div>

                  {!loadingSuggest && suggestions.length === 0 ? (
                    <div className="break-words px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      No instant matches for &ldquo;
                      {value.trim().length > 40 ? `${value.trim().slice(0, 40)}…` : value.trim()}
                      &rdquo;. Press Enter or inspect the results below.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {suggestions.map((item, idx) => {
                        const matchStyle = item.match ? getMatchTierStyle(item.match.tier) : null;
                        const statusStyle = getStatusStyle(item.status);
                        return (
                          <li key={item.company_number}>
                            <button
                              type="button"
                              onMouseEnter={() => setActiveIndex(idx)}
                              onClick={() => {
                                onSelectSuggestion(item);
                                setIsOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition ${
                                idx === activeIndex
                                  ? 'bg-indigo-50 dark:bg-indigo-500/15'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                  {item.name}
                                </p>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="font-mono">{item.company_number}</span>
                                  <span>· {item.state}</span>
                                  <span className="inline-flex items-center gap-1">
                                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                                    {item.status}
                                  </span>
                                  {item.match?.field === 'old_name' && item.old_name && (
                                    <span className="inline-flex items-center gap-1 text-cyan-800 dark:text-cyan-300">
                                      <History className="h-3 w-3 shrink-0" />
                                      <span className="truncate">Formerly {item.old_name}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                              {matchStyle && item.match && (
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset tabular-nums ${matchStyle.className}`}
                                >
                                  {matchStyle.label}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live over-length notice */}
        {isOverLimit && (
          <div
            role="status"
            className="mt-2.5 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <div className="flex items-start gap-2 sm:items-center">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0 dark:text-amber-400" />
              <span>
                Input is <strong className="tabular-nums">{value.trim().length}</strong> characters —
                searching the first {MAX_DISPLAY_QUERY} characters for speed and accuracy.
              </span>
            </div>
            <button
              type="button"
              onClick={handleTrimToFirstWords}
              className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300 transition hover:bg-amber-100 dark:bg-slate-900 dark:text-amber-200 dark:ring-amber-500/40"
            >
              <Scissors className="h-3 w-3" />
              Keep first 4 words
            </button>
          </div>
        )}

        {/* Helpful example lookups */}
        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
          <span className="text-xs text-slate-500 dark:text-slate-400">Try:</span>
          {EXAMPLE_QUERIES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                onSubmitQuery(sample.label);
                setIsOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-xs text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/70 hover:text-indigo-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:text-indigo-200"
            >
              <span className="font-medium">{sample.label}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                {sample.hint}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
