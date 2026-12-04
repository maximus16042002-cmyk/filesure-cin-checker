# CIN & LLPIN Checker

A web page for checking Indian company identifiers in bulk. Paste CINs and LLPINs, one per line, and
see for each one whether it is valid, exactly what is wrong if it is not, and what it encodes:
company or LLP, listed or unlisted, state, year of incorporation and company type.

Built as a technical assignment for FileSure.

**Live:** https://filesure-cin-checker-s5b8.vercel.app

> **Scope.** The checker validates an identifier's _format_ and decodes what the identifier itself
> contains. It does not confirm that a company exists or what its current MCA status is.

**Status:** validation engine done (R2), results UI next (R3). See [the rules](docs/VALIDATION_RULES.md).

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
src/components/            UI components
src/index.css              Design tokens (colours, fonts): one place to re-theme
```

## Stack

React 19, TypeScript 6, Vite 8, Tailwind CSS 4, Lucide icons, Vitest, ESLint, Prettier.
Deployed on Vercel. No backend: everything runs in the browser.

TypeScript is pinned to 6.0 because `typescript-eslint` does not yet support TypeScript 7.
