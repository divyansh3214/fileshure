const rawBaseUrl = import.meta.env.VITE_API_URL || '';
const API_BASE = rawBaseUrl.replace(/\/+$/, '');

function buildUrl(path, params = {}) {
  const url = `${API_BASE}${path}`;
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length > 0) searchParams.set(key, value.join(','));
    } else {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `${url}?${qs}` : url;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }
  return response.json();
}

export function fetchFilters(signal) {
  return fetchJson(buildUrl('/api/companies/filters'), { signal });
}

export function searchCompanies(params, signal) {
  return fetchJson(buildUrl('/api/companies/search', params), { signal });
}

export function suggestCompanies(q, limit = 6, signal) {
  return fetchJson(buildUrl('/api/companies/suggest', { q, limit }), { signal });
}

export function fetchCompanyDetail(companyNumber, signal) {
  return fetchJson(
    buildUrl(`/api/companies/${encodeURIComponent(companyNumber)}`),
    { signal }
  );
}
