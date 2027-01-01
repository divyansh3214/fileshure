/**
 * Ranking Engine Module
 * Deterministic multi-tier scoring:
 *   1. Exact match   (CIN, normalized name, normalized old_name, core name, core old_name)
 *   2. Prefix match  (CIN prefix, name prefix, old_name prefix, core prefix)
 *   3. Contains      (All-token match / substring match on name or old_name)
 *   4. Fuzzy match   (Fuse.js typo-tolerant match across name, old_name, CIN)
 */

const STATUS_BOOST = {
  Active: 0.4,
  Amalgamated: 0.2,
  'Under Liquidation': 0.1,
  'Strike Off': 0.0,
};

function allTokensMatch(haystack, tokens) {
  if (!haystack || tokens.length === 0) return false;
  const haystackTokens = haystack.split(' ');
  return tokens.every(
    (token) =>
      haystack.includes(token) &&
      haystackTokens.some((word) => word.startsWith(token) || word === token)
  );
}

function lengthProximityBonus(queryLen, targetLen, maxBonus = 2.5) {
  if (!targetLen || targetLen <= queryLen) return maxBonus;
  const ratio = queryLen / targetLen;
  return Number((ratio * maxBonus).toFixed(2));
}

function evaluateDeterministicMatch(company, processedQuery) {
  const { upperCompact, normalized, core, tokens } = processedQuery;
  const cin = company.company_number.toUpperCase();
  const normName = company.normalized_name;
  const normOld = company.normalized_old_name;
  const coreName = company.core_name;
  const coreOld = company.core_old_name;

  // --- Tier 1: EXACT MATCH ---
  if (cin === upperCompact) {
    return { tier: 'exact', field: 'company_number', score: 100, reason: 'Exact CIN match' };
  }
  if (normName === normalized) {
    return { tier: 'exact', field: 'name', score: 98, reason: 'Exact company name match' };
  }
  if (normOld && normOld === normalized) {
    return { tier: 'exact', field: 'old_name', score: 95, reason: 'Exact match on previous name' };
  }
  if (core && coreName === core) {
    return {
      tier: 'exact',
      field: 'name',
      score: 93,
      reason: 'Exact core name match (legal suffix normalized)',
    };
  }
  if (core && normOld && coreOld === core) {
    return {
      tier: 'exact',
      field: 'old_name',
      score: 91,
      reason: 'Exact core match on previous name',
    };
  }

  // --- Tier 2: PREFIX MATCH ---
  if (processedQuery.isCinLike && cin.startsWith(upperCompact)) {
    return {
      tier: 'prefix',
      field: 'company_number',
      score: Number((86 + lengthProximityBonus(upperCompact.length, cin.length, 3)).toFixed(1)),
      reason: 'CIN prefix match',
    };
  }
  if (normName.startsWith(normalized)) {
    return {
      tier: 'prefix',
      field: 'name',
      score: Number((83 + lengthProximityBonus(normalized.length, normName.length, 3)).toFixed(1)),
      reason: 'Starts with query',
    };
  }
  if (normOld && normOld.startsWith(normalized)) {
    return {
      tier: 'prefix',
      field: 'old_name',
      score: Number((79 + lengthProximityBonus(normalized.length, normOld.length, 3)).toFixed(1)),
      reason: 'Previous name starts with query',
    };
  }
  if (core && coreName.startsWith(core)) {
    return {
      tier: 'prefix',
      field: 'name',
      score: Number((76 + lengthProximityBonus(core.length, coreName.length, 2.5)).toFixed(1)),
      reason: 'Core name starts with query',
    };
  }
  if (core && normOld && coreOld.startsWith(core)) {
    return {
      tier: 'prefix',
      field: 'old_name',
      score: Number((73 + lengthProximityBonus(core.length, coreOld.length, 2.5)).toFixed(1)),
      reason: 'Previous core name starts with query',
    };
  }

  // --- Tier 3: CONTAINS / MULTI-TOKEN MATCH ---
  if (tokens.length > 1 && allTokensMatch(normName, tokens)) {
    return {
      tier: 'contains',
      field: 'name',
      score: Number((67 + lengthProximityBonus(normalized.length, normName.length, 2.5)).toFixed(1)),
      reason: 'All query terms matched in company name',
    };
  }
  if (tokens.length > 1 && normOld && allTokensMatch(normOld, tokens)) {
    return {
      tier: 'contains',
      field: 'old_name',
      score: Number((63 + lengthProximityBonus(normalized.length, normOld.length, 2.5)).toFixed(1)),
      reason: 'All query terms matched in previous name',
    };
  }
  if (normName.includes(normalized)) {
    return {
      tier: 'contains',
      field: 'name',
      score: Number((60 + lengthProximityBonus(normalized.length, normName.length, 2)).toFixed(1)),
      reason: 'Contains query text',
    };
  }
  if (normOld && normOld.includes(normalized)) {
    return {
      tier: 'contains',
      field: 'old_name',
      score: Number((57 + lengthProximityBonus(normalized.length, normOld.length, 2)).toFixed(1)),
      reason: 'Previous name contains query text',
    };
  }

  return null;
}

function getBestFuseField(fuseResult) {
  const matches = fuseResult.matches || [];
  if (matches.length === 0) {
    return 'name';
  }

  const keyToField = {
    company_number: 'company_number',
    normalized_name: 'name',
    core_name: 'name',
    normalized_old_name: 'old_name',
    core_old_name: 'old_name',
  };

  // Prefer the field containing the lowest index span / highest match coverage
  let bestKey = matches[0].key;
  let bestWeight = -1;

  for (const m of matches) {
    const coverage = (m.indices || []).reduce((sum, [s, e]) => sum + (e - s + 1), 0);
    const priorityBoost = m.key === 'company_number' ? 1.5 : m.key.includes('old_name') ? 1.0 : 1.2;
    const score = coverage * priorityBoost;
    if (score > bestWeight) {
      bestWeight = score;
      bestKey = m.key;
    }
  }

  return keyToField[bestKey] || 'name';
}

function toFuzzyScore(fuseScore, field) {
  // Fuse score is 0 (perfect) to 1 (no match). Map cleanly to 18..54 range so fuzzy always ranks below exact/prefix/contains.
  const clamped = Math.max(0, Math.min(1, fuseScore ?? 0.5));
  const fieldAdjustment = field === 'old_name' ? -2 : 0;
  const scaled = 54 - clamped * 36 + fieldAdjustment;
  return Number(Math.max(12, Math.min(54, scaled)).toFixed(1));
}

function toPublicCompany(company, match) {
  return {
    company_number: company.company_number,
    name: company.name,
    old_name: company.old_name,
    state: company.state,
    incorporated: company.incorporated,
    status: company.status,
    paid_up_capital_inr: company.paid_up_capital_inr,
    match,
  };
}

export function sortResults(items, sortMode = 'relevance') {
  const sorted = [...items];

  switch (sortMode) {
    case 'name_asc':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name_desc':
      sorted.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case 'capital_desc':
      sorted.sort((a, b) => b.paid_up_capital_inr - a.paid_up_capital_inr);
      break;
    case 'capital_asc':
      sorted.sort((a, b) => a.paid_up_capital_inr - b.paid_up_capital_inr);
      break;
    case 'incorporated_desc':
      sorted.sort((a, b) => b.incorporated.localeCompare(a.incorporated));
      break;
    case 'incorporated_asc':
      sorted.sort((a, b) => a.incorporated.localeCompare(b.incorporated));
      break;
    case 'relevance':
    default:
      sorted.sort((a, b) => {
        const scoreDiff = (b.match?.score ?? 0) - (a.match?.score ?? 0);
        if (Math.abs(scoreDiff) > 0.01) return scoreDiff;

        const aStatus = STATUS_BOOST[a.status] ?? 0;
        const bStatus = STATUS_BOOST[b.status] ?? 0;
        if (aStatus !== bStatus) return bStatus - aStatus;

        if (b.paid_up_capital_inr !== a.paid_up_capital_inr) {
          return b.paid_up_capital_inr - a.paid_up_capital_inr;
        }
        return a.name.localeCompare(b.name);
      });
      break;
  }

  return sorted;
}

export function rankCandidates({ candidates, fuseResults, processedQuery, sortMode = 'relevance' }) {
  const rankedMap = new Map();
  const allowedIds = new Set(candidates.map((c) => c.company_number));

  // Pass 1: Deterministic exact / prefix / contains ranking
  for (const company of candidates) {
    const match = evaluateDeterministicMatch(company, processedQuery);
    if (match) {
      rankedMap.set(company.company_number, toPublicCompany(company, match));
    }
  }

  // Pass 2: Fuzzy match augmentation via Fuse.js (handles typos & transposed chars)
  for (const fuseHit of fuseResults) {
    const company = fuseHit.item;
    if (!allowedIds.has(company.company_number)) continue;
    if (rankedMap.has(company.company_number)) continue;

    const field = getBestFuseField(fuseHit);
    const score = toFuzzyScore(fuseHit.score, field);
    const reason =
      field === 'old_name'
        ? 'Fuzzy match on previous name (typo-tolerant)'
        : field === 'company_number'
          ? 'Fuzzy CIN match'
          : 'Fuzzy name match (typo-tolerant)';

    rankedMap.set(
      company.company_number,
      toPublicCompany(company, {
        tier: 'fuzzy',
        field,
        score,
        fuseScore: Number((fuseHit.score ?? 0).toFixed(3)),
        reason,
      })
    );
  }

  const ranked = sortResults(Array.from(rankedMap.values()), sortMode);

  const tiers = { exact: 0, prefix: 0, contains: 0, fuzzy: 0 };
  let oldNameMatches = 0;

  for (const item of ranked) {
    if (item.match?.tier && tiers[item.match.tier] !== undefined) {
      tiers[item.match.tier] += 1;
    }
    if (item.match?.field === 'old_name') {
      oldNameMatches += 1;
    }
  }

  return { ranked, tiers, oldNameMatches };
}
