# FileSure Search Ranking

## Prompt

I’ve built a company search pipeline that normalizes names and CINs, applies exact/prefix/contains matching, then uses Fuse.js for fuzzy matches. Review the ranking tiers and suggest a clear scoring policy, useful edge cases, and a compact set of examples I can use to judge result quality. Do not edit files.

## Assistant response

## What the current ranking does

The implementation has four tiers, with deterministic matches evaluated before Fuse.js results:

- **Exact:** full CIN `100`; normalized current name `98`; previous name `95`; suffix-stripped current name `93`; suffix-stripped previous name `91`.
- **Prefix:** CIN prefix starts at `86`; current-name prefix at `83`; previous-name prefix at `79`; suffix-stripped current-name prefix at `76`; suffix-stripped previous-name prefix at `73`. Each gets a small length bonus.
- **Contains:** all-token matches on current or previous name start at `67` or `63`; literal substring matches start at `60` or `57`.
- **Fuzzy:** Fuse score is mapped to `12–54`, with a two-point deduction for previous-name matches.

Relevance sorting compares the numeric score first. Status and capital only break score ties, so the `STATUS_BOOST` name is a little misleading: status is not currently added to the score. The score comment in `toFuzzyScore` says `18..54`, while the clamp allows `12..54`. See [rankingEngine.js](/C:/Users/divya/Desktop/fileshure/backend/src/services/rankingEngine.js) and [searchService.js](/C:/Users/divya/Desktop/fileshure/backend/src/services/searchService.js).

## Scoring policy I’d use

Keep the tier order explicit and make the score ranges non-overlapping. Treat the score as match relevance; use a separate, documented tie-break order after it:

| Tier | Suggested range | Within-tier ordering |
|---|---:|---|
| Exact | 90–100 | CIN, current full name, previous full name, current core name, previous core name |
| Prefix | 70–89 | CIN, current name, previous name; then prefer the longer query coverage |
| Contains | 50–69 | Current name before previous name; all-token before substring |
| Fuzzy | 0–49 | Better Fuse score first; current name before previous name |

That preserves the existing intent while making it easy to tell from a score which tier a result belongs to. If you keep a single score, document exactly how field and length affect it. Otherwise, sorting by `(tier, match quality, field priority)` and exposing a display score separately avoids accidental tier crossings.

I’d remove status and capital from relevance tie-breaking, or label them as explicit tie-breakers in the product behavior. They reflect company attributes, not how well the query matched. Also consider exposing the Fuse score and matched field consistently so reviewers can explain why a fuzzy result ranked where it did.

## Edge cases worth deciding

- **Token matching:** `allTokensMatch` ignores query word order and accepts a query token as a prefix of a target word. That can be useful for partial words, but can also produce broad contains matches. Decide whether token prefixes belong in contains or should be limited to full words.
- **CIN-like text:** partial CIN prefixes are deterministic, but a non-full CIN can still fall through to Fuse. Decide whether CIN-like input should be restricted to CIN matches, especially for near-CIN typos.
- **Filtered fuzzy recall:** Fuse returns at most 200 global hits before the candidate filter is applied. A valid match under a restrictive filter can be absent if it falls outside that global cutoff.
- **Multiple matching fields:** the deterministic path returns the first qualifying field, so a previous-name exact match can beat a current-name core match based on branch order. Define that precedence deliberately.
- **Single-character queries:** they only match name prefixes; CIN prefixes and fuzzy search are skipped. Make sure that limitation is intended.
- **Long queries:** Fuse searches a truncated 80-character pattern, while deterministic matching uses the processed query. A result can therefore be eligible under one path but not the other.
- **Normalization collisions:** punctuation removal and abbreviation expansion can make distinct raw names normalize identically. Include cases like `&`/`and`, dotted abbreviations, and legal suffixes.

## Compact quality set

Use a small labeled set with the expected top result, tier, and field. Include these cases:

1. Exact full CIN → that company, exact / `company_number`.
2. Exact current name with punctuation and suffix abbreviation → that company, exact / `name`.
3. Exact previous name → renamed company, exact / `old_name`.
4. Suffix-free core name → intended company, exact / `name`.
5. Short name prefix shared by several companies → closest prefix result first.
6. Multi-token query in a different order → verify whether order-insensitive contains is desired.
7. One query token that is only a prefix of a target word → verify whether current contains behavior is acceptable.
8. One-character query → only the intended prefix behavior, with no noisy fuzzy results.
9. One-character typo or transposition in a multiword name → intended company appears as fuzzy and ranks above unrelated fuzzy hits.
10. Partial and malformed CINs → verify the intended CIN-prefix or no-result policy.
11. Same query with a restrictive state/status filter → matching result remains findable if it exists in that filtered set.
12. Two equally good name matches with different statuses/capital → confirm the tie-break behavior is intentional.

Existing tests already cover normalization, full-CIN exact match, previous-name matching, a typo, filters, invalid punctuation, and unmatched full CIN in [searchService.test.js](/C:/Users/divya/Desktop/fileshure/backend/src/services/searchService.test.js).

## Follow-up: check whether search matching works

**User:** Check whether the current feature works for an exact CIN, a current company name, a former name, and a typo. Tell me what the code does in each case and call out any real gap.

**Assistant:** The exact CIN and deterministic current/former-name checks are evaluated before fuzzy results. A typo can fall through to Fuse.js. One gap remains: Fuse returns up to 200 global hits, and `rankCandidates()` filters those against the SQL candidate set afterward. A valid fuzzy hit can be missed when it falls outside that cutoff. Fixing that requires searching the filtered subset or changing candidate generation; the excerpt below shows the current flow, not a fix for that gap.

## Data flow and code reference

`processQuery()` normalizes the text, then `rankCandidates()` checks deterministic matches before adding eligible Fuse hits and sorting them. This excerpt is from `backend/src/services/rankingEngine.js`:

```js
const rankedMap = new Map();
const allowedIds = new Set(candidates.map((c) => c.company_number));

for (const company of candidates) {
  const match = evaluateDeterministicMatch(company, processedQuery);
  if (match) rankedMap.set(company.company_number, toPublicCompany(company, match));
}

for (const fuseHit of fuseResults) {
  const company = fuseHit.item;
  if (!allowedIds.has(company.company_number)) continue;
  if (rankedMap.has(company.company_number)) continue;
  const field = getBestFuseField(fuseHit);
  const score = toFuzzyScore(fuseHit.score, field);
  rankedMap.set(
    company.company_number,
    toPublicCompany(company, {
      tier: 'fuzzy',
      field,
      score,
      fuseScore: Number((fuseHit.score ?? 0).toFixed(3)),
    })
  );
}
```


