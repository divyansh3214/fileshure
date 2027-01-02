# Company Data Quality

## Prompt

FileSure’s demo registry has 600 CSV-backed company records with current names, former names, CINs, states, statuses, and capital values. Propose validation rules and a lightweight data-quality report that would catch malformed CINs, missing fields, duplicates, and inconsistent former-name records. Do not edit files.

## Assistant response

## Suggested validation rules

Treat `company_number` (CIN) as the record key. For this demo’s format, require 21 uppercase characters matching `^[UL][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$`. Check uniqueness after trimming and uppercasing; report malformed CINs separately from duplicate CINs.

Require nonblank `name`, `state`, `incorporated`, and `status`. Keep `old_name` optional. Require `incorporated` to be a real ISO date in `YYYY-MM-DD` format, and `paid_up_capital_inr` to be a nonnegative whole number. Check states and statuses against configured allowed values so typos are visible.

For former names, trim and normalize whitespace and case before comparing. Flag an `old_name` that matches the current `name`, and flag duplicate aliases or aliases that match another record’s current name for review. Those cross-record matches should be warnings: they can be legitimate, so they shouldn’t automatically reject a row.

## Lightweight report

Generate a read-only CLI report from the CSV, with:

- **Summary:** rows read, rows accepted, and counts by issue type and severity.
- **Errors:** malformed or duplicate CINs, missing required values, invalid dates, and invalid or negative capital.
- **Warnings:** current name equals former name, former-name collisions, and values outside configured state or status lists.
- **Row details:** CSV line number, CIN when available, field, observed value, and rule triggered.

Keep row-level issues in a CSV or JSON file and print a compact summary to the console. Treat the same CIN appearing twice as one duplicate group, while listing every affected row.

## Snapshot of the current CSV

I checked `backend/data/companies.csv` read-only. It contains 600 rows with the expected columns. All rows have current name, CIN, state, incorporation date, status, and capital populated; 510 have no former name, which is valid if `old_name` is optional. The 600 CINs pass the format check and are unique, and none of the populated former names match their current names.

## Follow-up: check the current records before changing seed data

**User:** Check whether the current CSV has missing required values, duplicate or malformed CINs, and former names that conflict with current names. Summarize the findings so I can decide what to correct.

**Assistant:** The review found 600 rows, 600 unique CINs matching the expected format, and no populated former name equal to its current name. The required fields are populated; an empty former name is allowed. The existing seeder only skips rows missing CIN or current name, so the broader checks in the proposed report are not yet enforced during import.

## Data flow and code reference

The current import path parses CSV rows, skips rows without a CIN or current name, then normalizes current and former names before upserting them. This excerpt is from `backend/src/db/seed.js`; it is the import behavior, not the fuller validation report proposed above.

```js
if (!row.company_number || !row.name) continue;

records.push({
  company_number: row.company_number,
  name: row.name,
  old_name: row.old_name || '',
  state: row.state,
  incorporated: row.incorporated,
  status: row.status,
  paid_up_capital_inr: Number.parseInt(row.paid_up_capital_inr, 10) || 0,
});
```


