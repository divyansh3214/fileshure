/**
 * Query Processing Module
 * - Caps excessively long inputs to keep search fast and safe
 * - Normalizes unicode, casing, punctuation, and extra whitespace
 * - Expands common corporate abbreviations (e.g. "Pvt" -> "private", "Ltd" -> "limited")
 * - Extracts suffix-stripped core name for cleaner exact/prefix matching
 * - Detects CIN (Company Identification Number) lookups and invalid symbol-only inputs
 */

export const MAX_QUERY_LENGTH = 120;

const ABBREVIATION_MAP = new Map([
  ['pvt', 'private'],
  ['ltd', 'limited'],
  ['co', 'company'],
  ['corp', 'corporation'],
  ['inc', 'incorporated'],
  ['llp', 'llp'],
]);

const LEGAL_SUFFIX_REGEX = /\s*(?:private limited|public limited|private|limited|llp)\s*$/i;
const CIN_LIKE_REGEX = /^[LU]\d{2,5}/i;
const FULL_CIN_REGEX = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/i;

export function normalizeText(input = '') {
  if (!input) return '';

  const cleaned = String(input)
    .normalize('NFKC')
    .toLowerCase()
    // Normalize dotted abbreviations like "p.v.t." or "pvt.ltd."
    .replace(/\bp\.?\s*v\.?\s*t\.?\b/g, 'pvt')
    .replace(/\bl\.?\s*t\.?\s*d\.?\b/g, 'ltd')
    // Replace ampersands and punctuation (including parentheses around "(India)") with spaces
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const expandedTokens = cleaned.split(' ').map((token) => ABBREVIATION_MAP.get(token) || token);
  return expandedTokens.join(' ');
}

export function stripLegalSuffix(normalized = '') {
  if (!normalized) return '';
  const stripped = normalized.replace(LEGAL_SUFFIX_REGEX, '').trim();
  return stripped || normalized;
}

export function processQuery(rawInput = '') {
  const originalRaw = String(rawInput ?? '').trim();
  const truncated = originalRaw.length > MAX_QUERY_LENGTH;
  const raw = truncated ? originalRaw.slice(0, MAX_QUERY_LENGTH).trim() : originalRaw;

  const upperCompact = raw.replace(/\s+/g, '').toUpperCase();
  const isFullCin = FULL_CIN_REGEX.test(upperCompact);
  const isCinLike = isFullCin || CIN_LIKE_REGEX.test(upperCompact);

  const normalized = normalizeText(raw);
  const core = stripLegalSuffix(normalized);
  const tokens = normalized ? normalized.split(' ') : [];

  const isBlank = originalRaw.length === 0;
  const isInvalid = !isBlank && normalized.length === 0;
  const isTooShort = !isBlank && !isInvalid && normalized.length < 2;

  const normalizations = [];
  if (!isBlank && !isInvalid) {
    if (truncated) {
      normalizations.push(`trimmed to ${MAX_QUERY_LENGTH} chars`);
    }
    if (raw.toLowerCase() !== raw) {
      normalizations.push('lowercased');
    }
    if (/[^a-zA-Z0-9\s]/.test(raw)) {
      normalizations.push('stripped punctuation');
    }
    if (/\b(?:pvt|ltd|co|corp|inc)\b/i.test(raw)) {
      normalizations.push('expanded corporate abbreviations');
    }
    if (core && core !== normalized) {
      normalizations.push('extracted core name');
    }
    if (isCinLike) {
      normalizations.push(isFullCin ? 'detected full CIN' : 'detected partial CIN');
    }
  }

  return {
    raw,
    originalLength: originalRaw.length,
    maxLength: MAX_QUERY_LENGTH,
    truncated,
    upperCompact,
    normalized,
    core,
    tokens,
    isCinLike,
    isFullCin,
    isBlank,
    isInvalid,
    isTooShort,
    isEmpty: isBlank,
    normalizations,
  };
}
