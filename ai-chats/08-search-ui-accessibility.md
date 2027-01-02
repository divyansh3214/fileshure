# Search UI Accessibility

## Prompt

FileSure’s React UI includes a company search box, status and state filters, a results table, pagination, and a saved watchlist. Give me an accessibility and keyboard-navigation review checklist tailored to this flow, with the highest-value fixes first. Do not edit files.

## Assistant response

## Highest-value fixes

1. **Make result rows keyboard operable.** In table view, company rows use click handlers on non-focusable elements; in card view, the company details area does too. A keyboard user can reach the copy and save buttons, but may not be able to open a company. Make the company name or a dedicated “View details” control a real button, and ensure it doesn’t interfere with the row’s other buttons.

2. **Complete the search autocomplete semantics.** The search input has combobox attributes, but the suggestions and recent searches are buttons without listbox/option relationships, and there’s no `aria-controls` or `aria-activedescendant`. Add a stable listbox ID, option IDs, and active-option reporting; announce loading and “no matches” updates. Keep Arrow keys, Enter, and Escape working, and verify focus stays predictable when choosing an item.

3. **Label the state and sort selectors.** The selectors in FilterBar have no associated visible labels or accessible names. Add labels such as “Filter by state” and “Sort results,” and check that selected values are conveyed clearly to screen readers.

4. **Announce result updates and errors.** Search results and loading changes are not clearly exposed as status updates. Add a concise polite live region for result count/loading completion, and an alert for search errors. Avoid making the whole results table live, which could cause excessive announcements.

5. **Check focus management for the watchlist drawer and company dialog.** Both use native `<dialog>` and `showModal()`, which helps with modal focus containment. Verify keyboard open/close, Escape, focus return to the opener, and sensible initial focus in each dialog. The drawer can open from the header; the company dialog can open from results or the watchlist, so test both paths.

6. **Expose sort state accessibly.** Sortable table headers are buttons, but the active sort direction should be communicated with `aria-sort` on the relevant header. Confirm keyboard users can tell the active column and direction.

7. **Test watchlist actions without a mouse.** Save/remove buttons have accessible names and pressed state in results, and watchlist entries have remove controls. Check Tab order, visible focus, meaningful labels, and that the saved count and add/remove feedback are announced after actions.

## Keyboard and screen reader pass

- Tab through search, filters, view toggle, export, results, pagination, and watchlist. Confirm no dead ends, skipped essential actions, or focus loss after searching, changing filters, or changing pages.
- In search, test `/` to focus, typing, Arrow keys, Enter, Escape, clear search, recent lookup, and suggestion selection. Ensure `/` does not hijack typing in any editable control.
- In table and card views, open a company, copy its CIN, save it, and return to the same place in the results.
- In pagination, confirm the current page is announced, previous/next disabled states are clear, and page changes are announced without unexpected scroll or focus jumps.
- Repeat key paths at browser zoom and with a screen reader, in both light and dark themes. Check visible focus indicators and text/control contrast.

I based this review on the React components in `HeroSearch`, `FilterBar`, `ResultsList`, `Pagination`, `SavedDrawer`, and `CompanyDetailModal`.

## Follow-up: check whether search works from the keyboard

**User:** Check the current search box as a user would: focus it, type a company name, move through suggestions, choose one, and clear the query. Tell me what works and what still needs an accessibility fix.

**Assistant:** The field has a search label and combobox role, the `/` shortcut focuses it, and the suggestion flow is driven by `HeroSearch`. The review found that the options need stronger listbox/option relationships and active-descendant reporting for assistive technology. Keep testing Arrow, Enter, and Escape behavior after adding those semantics.

## Data flow and code reference

The search component gives the input an accessible name and combobox role, then passes changes up to `App`, which debounces the value before requesting results. This excerpt is from `frontend/src/components/HeroSearch.jsx`:

```jsx
<input
  ref={inputRef}
  type="search"
  role="combobox"
  aria-expanded={showRecent || showSuggestions}
  aria-autocomplete="list"
  value={value}
  onChange={(event) => {
    onChange(event.target.value);
    setIsOpen(true);
  }}
  aria-label="Search company name, former name, or CIN"
/>
```


