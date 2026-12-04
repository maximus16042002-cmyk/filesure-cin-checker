import { toCodePoints } from '../lib/positions';

interface RawTextProps {
  text: string;
  /** 1-based code-point positions to highlight (e.g. an issue's rawPositions). */
  highlight?: number[];
  className?: string;
}

const hex = (c: string) =>
  'U+' + (c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0');

/**
 * Renders an identifier character by character (by code point, matching engine positions),
 * making whitespace and invisible characters visible and highlighting given positions.
 */
export function RawText({ text, highlight = [], className = '' }: RawTextProps) {
  const marked = new Set(highlight);
  const chars = toCodePoints(text);
  return (
    <span className={`font-mono break-all ${className}`}>
      {chars.map((c, i) => {
        const hot = marked.has(i + 1);
        const base = hot ? 'rounded-[2px] bg-invalid-soft text-invalid ring-1 ring-invalid/40' : '';
        if (c === ' ') {
          return (
            <span key={i} className={`text-line-strong ${base}`} title="Space">
              ·
            </span>
          );
        }
        if (c === '\t') {
          return (
            <span key={i} className={`text-muted ${base}`} title="Tab">
              ⇥
            </span>
          );
        }
        if (/^[\p{C}\p{Z}]$/u.test(c)) {
          return (
            <span
              key={i}
              className={`mx-px rounded-sm border border-line-strong px-0.5 align-middle text-[10px] text-muted ${base}`}
              title={`Invisible character ${hex(c)}`}
            >
              {hex(c)}
            </span>
          );
        }
        return (
          <span key={i} className={base}>
            {c}
          </span>
        );
      })}
    </span>
  );
}
