# CIN & LLPIN Checker

A web page for checking Indian company identifiers in bulk. Paste CINs and LLPINs, one per line, and
see for each one whether it is valid, exactly what is wrong if it is not, and what it encodes:
company or LLP, listed or unlisted, state, year of incorporation and company type.

Built as a technical assignment for FileSure.

**Live:** https://filesure-cin-checker-s5b8.vercel.app

> **Scope.** The checker validates an identifier's _format_ and decodes what the identifier itself
> contains. It does not confirm that a company exists or what its current MCA status is.

**Status:** validation engine (R2) and the full results interface (R3) are done. See
[the rules](docs/VALIDATION_RULES.md).

## What it does

- **Paste up to 5,000 identifiers**, one per line. Line numbers beside the input match the line
  numbers in the results, blank lines included. A live counter shows the count and warns when the
  list is over the limit. Try the CIN, LLPIN or mixed examples. Press Ctrl+Enter (⌘+Enter on a Mac)
  to check.
- **Every identifier gets one of four statuses:** Valid, Valid with notes, Needs review or Invalid.
  Invalid identifiers list every error, with its exact character position. The most specific error
  comes first: for `CIN: L17110MH1973PLC019786` or a trailing comma, the extra characters are
  named with their positions (nothing is removed or repaired automatically). Needs review and
  Valid with notes rows say why, without expanding.
- **A summary covers the whole batch:** totals for each status, duplicates, and how many CINs, LLPINs
  and unrecognised lines there are.
- **The results table:**
  - search by identifier, state, company type or line number;
  - filter by status, type and duplicates;
  - 50 rows per page;
  - expand a row for details;
  - copy one result, or copy every valid identifier at once.
- **Expanded CIN details:** the identifier split into segments, what each segment encodes, each issue
  with its position and rule, and the input as pasted and as checked.
- **LLPIN details:** state, year and listing status are shown as not encoded, never guessed.
- **Nothing is invented.** The interface shows only what the engine decodes. Unknown state or class
  codes are shown as written, and no name is attached to them.

## Screenshots

| Empty state                                      | Validation results                                          |
| ------------------------------------------------ | ----------------------------------------------------------- |
| ![Empty state](docs/screenshots/empty-state.png) | ![Results with expanded rows](docs/screenshots/results.png) |

**Error states:** an invalid CIN with four errors marked, a CIN pasted with a label, the 5,000
limit, and checking with nothing pasted.

![Invalid identifier detail](docs/screenshots/invalid-detail.png)

`CIN: L17110MH1973PLC019786` (from the mixed example): the extra characters are named and
highlighted with their positions, and nothing is removed or repaired automatically.

![Embedded identifier detail](docs/screenshots/embedded-detail.png)

| Over the limit                                           | Nothing to check                                 |
| -------------------------------------------------------- | ------------------------------------------------ |
| ![Over the 5,000 limit](docs/screenshots/over-limit.png) | ![Empty check](docs/screenshots/empty-check.png) |

**Mobile (375 px):**

<img src="docs/screenshots/mobile-results.png" alt="Results on a 375px screen" width="300">

## Run locally

Requires Node.js 20.19+ (developed on Node 26).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command            | What it does                                                       |
| ------------------ | ------------------------------------------------------------------ |
| `npm run dev`      | Development server                                                 |
| `npm run build`    | Type-check and build to `dist/`                                    |
| `npm run preview`  | Serve the production build                                         |
| `npm test`         | Run unit tests (Vitest)                                            |
| `npm run coverage` | Unit tests with a coverage report (`coverage/index.html`)          |
| `npm run lint`     | ESLint                                                             |
| `npm run format`   | Format with Prettier                                               |
| `npm run check`    | Type-check + lint + format check + tests (run before every commit) |

## Project layout

```
docs/VALIDATION_RULES.md   Every validation rule, with its evidence source
data/state-codes.json      CIN state-code reference data, with provenance per code
fixtures/identifiers.json  Test identifiers, each tagged gov / filing / public / synthetic
src/lib/                   Validation engine: pure TypeScript, no React (entry point: pipeline.ts)
  pipeline.ts              checkBatch / checkIdentifier: runs every step below, applies the 5,000 cap
  tokenize.ts              Splits pasted text into lines (newlines only), keeps line numbers
  normalize.ts             Approved clean-ups only (spaces, invisibles, case, LLPIN hyphen), with notes
  detect.ts                CIN, LLPIN or unrecognised
  validateCin.ts           CIN structure, every error with its position; future-year check (IST)
  validateLlpin.ts         LLPIN structure, every error with its position
  decodeCin.ts             What a valid CIN encodes; Needs review for unknown state/class codes
  semanticChecks.ts        Warnings such as W1 (listed + private class)
  duplicates.ts            Duplicate detection on the normalised value
  stateCodes.ts            Reads data/state-codes.json
  companyClasses.ts        Class codes and the company type shown for each
  messages.ts              Every user-facing message (edit wording here)
  types.ts                 Result, issue and status types
  positions.ts             Code-point position to UTF-16 range helper (for highlighting)
  presentation.ts          Labels and display fields for results (no validation logic)
  resultsView.ts           Search, filters and pagination (pure functions)
  examples.ts              Example batches for the "Try" buttons
  embedded.ts              Finds one identifier inside extra text, for a clearer error (E1)
  inputLayout.ts           Line-number gutter and input height numbers
src/useChecker.ts          Page state; calls checkBatch() and nothing else validates
src/components/            UI components (input, summary, toolbar, table, details, pagination)
docs/screenshots/          README screenshots
src/index.css              Design tokens (colours, fonts): one place to re-theme
```

## Stack

React 19, TypeScript 6, Vite 8, Tailwind CSS 4, Lucide icons, Vitest, ESLint, Prettier.
Deployed on Vercel. No backend: everything runs in the browser.

TypeScript is pinned to 6.0 because `typescript-eslint` does not yet support TypeScript 7.
