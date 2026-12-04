# CIN & LLPIN Checker

A web page for checking Indian company identifiers in bulk. Paste CINs and LLPINs, one per line, and
see for each one whether it is valid, exactly what is wrong if it is not, and what it encodes:
company or LLP, listed or unlisted, state, year of incorporation and company type.

Built as a technical assignment for FileSure.

**Live:** https://filesure-cin-checker-s5b8.vercel.app

> **Scope.** The checker validates an identifier's _format_ and decodes what the identifier itself
> contains. It does not confirm that a company exists or what its current MCA status is.

**Status:** R1 scaffold. The validator is being built (R2). See [the rules](docs/VALIDATION_RULES.md).

## Run locally

Requires Node.js 20.19+ (developed on Node 26).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command           | What it does                                                       |
| ----------------- | ------------------------------------------------------------------ |
| `npm run dev`     | Development server                                                 |
| `npm run build`   | Type-check and build to `dist/`                                    |
| `npm run preview` | Serve the production build                                         |
| `npm test`        | Run unit tests (Vitest)                                            |
| `npm run lint`    | ESLint                                                             |
| `npm run format`  | Format with Prettier                                               |
| `npm run check`   | Type-check + lint + format check + tests (run before every commit) |

## Project layout

```
docs/VALIDATION_RULES.md   Every validation rule, with its evidence source
data/state-codes.json      CIN state-code reference data, with provenance per code
fixtures/identifiers.json  Test identifiers, each tagged gov / filing / public / synthetic
src/lib/                   Pure TypeScript logic (no React): parsing, validation, decoding
src/components/            UI components
src/index.css              Design tokens (colours, fonts): one place to re-theme
```

## Stack

React 19, TypeScript 6, Vite 8, Tailwind CSS 4, Lucide icons, Vitest, ESLint, Prettier.
Deployed on Vercel. No backend: everything runs in the browser.

TypeScript is pinned to 6.0 because `typescript-eslint` does not yet support TypeScript 7.
