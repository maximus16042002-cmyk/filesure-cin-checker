import { BookOpenText, CodeXml } from 'lucide-react';

const REPO_URL = 'https://github.com/maximus16042002-cmyk/filesure-cin-checker';
const RULES_URL = `${REPO_URL}/blob/main/docs/VALIDATION_RULES.md`;

export function AppHeader() {
  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-xl font-semibold tracking-tight text-brand">
            FileSure
          </span>
          <span className="hidden h-4 w-px bg-line-strong sm:block" aria-hidden="true" />
          <span className="hidden text-sm font-medium text-ink-soft sm:block">
            CIN &amp; LLPIN Checker
          </span>
        </div>
        <nav aria-label="Project links" className="flex items-center gap-1 text-sm">
          <a
            href={RULES_URL}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-ink-soft hover:bg-paper hover:text-ink"
          >
            <BookOpenText className="size-4" aria-hidden="true" />
            <span>Validation rules</span>
          </a>
          <a
            href={REPO_URL}
            className="inline-flex min-h-11 items-center rounded-md px-3 text-ink-soft hover:bg-paper hover:text-ink"
            aria-label="Source code on GitHub"
          >
            <CodeXml className="size-4" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}

export function AppFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
        <p>Built as a technical assignment for FileSure. Not affiliated with MCA.</p>
        <p>Format checks only · Not legal advice</p>
      </div>
    </footer>
  );
}
