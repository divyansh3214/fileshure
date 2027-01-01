const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInrExact(amount) {
  const value = Number(amount) || 0;
  return inrFormatter.format(value);
}

export function formatInrCompact(amount) {
  const value = Number(amount) || 0;
  if (value >= 1e7) {
    return `₹${(value / 1e7).toFixed(2)} Cr`;
  }
  if (value >= 1e5) {
    return `₹${(value / 1e5).toFixed(2)} L`;
  }
  return inrFormatter.format(value);
}

export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getCompanyAge(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let years = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    years -= 1;
  }
  if (years < 1) return '<1 yr';
  return `${years} ${years === 1 ? 'yr' : 'yrs'}`;
}

export function getEntityType(cin = '') {
  const upper = String(cin).toUpperCase();
  if (upper.includes('PTC')) return 'Private Limited';
  if (upper.includes('PLC')) return 'Public Limited';
  if (upper.includes('OPC')) return 'One Person Co.';
  if (upper.includes('NPL')) return 'Section 8 / Non-Profit';
  return 'Corporate Entity';
}

export function getStatusStyle(status) {
  switch (status) {
    case 'Active':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-400/25',
        dot: 'bg-emerald-500 dark:bg-emerald-400',
        bar: 'bg-emerald-500',
        pillActive:
          'bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:border-emerald-500',
      };
    case 'Amalgamated':
      return {
        badge:
          'bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/12 dark:text-sky-300 dark:ring-sky-400/25',
        dot: 'bg-sky-500 dark:bg-sky-400',
        bar: 'bg-sky-500',
        pillActive:
          'bg-sky-600 text-white border-sky-600 dark:bg-sky-500 dark:border-sky-500',
      };
    case 'Under Liquidation':
      return {
        badge:
          'bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/12 dark:text-amber-300 dark:ring-amber-400/25',
        dot: 'bg-amber-500 dark:bg-amber-400',
        bar: 'bg-amber-500',
        pillActive:
          'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:border-amber-500',
      };
    case 'Strike Off':
    default:
      return {
        badge:
          'bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-400/25',
        dot: 'bg-rose-500 dark:bg-rose-400',
        bar: 'bg-rose-500',
        pillActive:
          'bg-rose-600 text-white border-rose-600 dark:bg-rose-500 dark:border-rose-500',
      };
  }
}

export function getMatchTierStyle(tier) {
  switch (tier) {
    case 'exact':
      return {
        label: 'Exact',
        className:
          'bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/30',
        meter: 'bg-indigo-600 dark:bg-indigo-400',
      };
    case 'prefix':
      return {
        label: 'Prefix',
        className:
          'bg-violet-50 text-violet-700 ring-violet-600/20 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/30',
        meter: 'bg-violet-600 dark:bg-violet-400',
      };
    case 'contains':
      return {
        label: 'Contains',
        className:
          'bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-700/60 dark:text-slate-200 dark:ring-slate-500/40',
        meter: 'bg-slate-500 dark:bg-slate-400',
      };
    case 'fuzzy':
    default:
      return {
        label: 'Fuzzy',
        className:
          'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30',
        meter: 'bg-amber-500 dark:bg-amber-400',
      };
  }
}

/**
 * Safely returns highlight segments for query tokens inside text (no raw HTML injection).
 */
export function getHighlightParts(text, query) {
  if (!text || !query || !query.trim()) {
    return [{ text: text || '', match: false }];
  }

  const safeQuery = query.trim().slice(0, 120);
  const tokens = Array.from(
    new Set(
      safeQuery
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.replace(/[^a-z0-9]/g, ''))
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 8);

  if (tokens.length === 0) {
    return [{ text, match: false }];
  }

  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const rawParts = text.split(regex);
  return rawParts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      match: tokens.some((tok) => tok === part.toLowerCase()),
    }));
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCompaniesToCsv(companies, filename = 'filesure-companies.csv') {
  const headers = [
    'company_number',
    'name',
    'old_name',
    'state',
    'incorporated',
    'status',
    'paid_up_capital_inr',
    'match_tier',
    'match_score',
  ];

  const rows = companies.map((c) =>
    [
      c.company_number,
      c.name,
      c.old_name || '',
      c.state,
      c.incorporated,
      c.status,
      c.paid_up_capital_inr,
      c.match?.tier || '',
      c.match?.score ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
