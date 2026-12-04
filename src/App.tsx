import { BookOpenText, CodeXml, ShieldCheck } from 'lucide-react';
import { CinSegments } from './components/CinSegments';

const REPO_URL = 'https://github.com/maximus16042002-cmyk/filesure-cin-checker';
const RULES_URL = `${REPO_URL}/blob/main/docs/VALIDATION_RULES.md`;

// The assignment's own example. Meanings come from docs/VALIDATION_RULES.md
// (MH: §5.3, PLC: §5.4). The industry code is deliberately shown raw (§5.2).
const EXAMPLE_CIN = 'L17110MH1973PLC019786';

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-xl font-semibold tracking-tight text-brand">
              FileSure
            </span>
            <span className="hidden h-4 w-px bg-line-strong sm:block" aria-hidden="true" />
            <span className="hidden text-sm font-medium text-ink-soft sm:block">
              CIN &amp; LLPIN Checker
            </span>
          </div>
          <nav className="flex items-center gap-1 text-sm">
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-12 pb-16 sm:px-6 sm:pt-20">
        <section aria-labelledby="hero-title" className="max-w-2xl">
          <p className="text-sm font-medium text-brand">Company &amp; LLP identifiers</p>
          <h1
            id="hero-title"
            className="mt-3 font-display text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl"
          >
            Check CINs and LLPINs, and see exactly what each one says.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-pretty text-ink-soft">
            Paste a list, one identifier per line. For each, you&rsquo;ll see whether it&rsquo;s
            valid, exactly what&rsquo;s wrong if it isn&rsquo;t, and what it encodes: listing
            status, state, year of incorporation and company type.
          </p>
          <p className="mt-5 flex items-start gap-2 text-sm text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-valid" aria-hidden="true" />
            <span>
              Checks the identifier&rsquo;s format only. It does not confirm a company&rsquo;s
              current status on the MCA register.
            </span>
          </p>
        </section>

        <section
          aria-labelledby="anatomy-title"
          className="mt-12 rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(20,26,38,0.04)] sm:p-8"
        >
          <h2 id="anatomy-title" className="text-sm font-semibold text-ink">
            Anatomy of a CIN
          </h2>
          <p className="mt-1 text-sm text-muted">
            21 characters, six parts. Everything below is read from the number itself.
          </p>
          <div className="mt-6">
            <CinSegments
              cin={EXAMPLE_CIN}
              meanings={{
                listing: 'listed',
                industry: 'raw NIC-based code',
                state: 'Maharashtra',
                year: 'year of incorporation',
                class: 'public company',
                registration: 'ROC registration number',
              }}
            />
          </div>
          <div className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-sm sm:flex-row sm:items-center sm:gap-4">
            <span className="w-fit rounded-md border border-line-strong bg-paper px-2 py-1 font-mono font-medium tracking-[0.08em]">
              AAA-1234
            </span>
            <span className="text-ink-soft">
              LLPINs identify an LLP only. State, year and type are not encoded in them.
            </span>
          </div>
        </section>

        <p className="mt-8 rounded-lg border border-dashed border-line-strong px-4 py-3 text-sm text-muted">
          Preview build. Batch checking is being built and will appear here.
        </p>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
          <p>Built as a technical assignment for FileSure. Not affiliated with MCA.</p>
          <p>Format checks only · Not legal advice</p>
        </div>
      </footer>
    </div>
  );
}
