/**
 * Layout numbers for the input box and its line-number gutter. Pure functions, no React, so the
 * gutter's numbering and the box's height are unit-tested.
 */
import { splitLines } from './tokenize';

/** Visible lines before the box scrolls: shorter on phones so the Check button stays in view. */
export const VISIBLE_LINES = { mobile: 6, desktop: 9 } as const;

/** Must match the textarea's classes: leading-7 (1.75rem) and py-3.5 (0.875rem top and bottom). */
export const LINE_HEIGHT_REM = 1.75;
export const PADDING_Y_REM = 0.875;

/** Height of a box showing exactly `lines` lines, in rem. */
export function textareaHeightRem(lines: number): number {
  return lines * LINE_HEIGHT_REM + 2 * PADDING_Y_REM;
}

/** Physical lines in the text, blank ones included: the same numbering results use. */
export function physicalLineCount(text: string): number {
  return splitLines(text).length;
}

/** The gutter's content: one number per physical line, newline-separated. */
export function gutterText(lineCount: number): string {
  return Array.from({ length: Math.max(1, lineCount) }, (_, i) => i + 1).join('\n');
}

/** Digits shown for the largest line number: at least 2. */
export function gutterDigits(lineCount: number): number {
  return Math.max(2, String(Math.max(1, lineCount)).length);
}

/**
 * Gutter width in rem: each digit of the 12px mono numbers is about 0.45rem wide (0.5 leaves
 * room), plus 1.75rem of padding. The textarea's left padding is this width plus its own.
 */
export function gutterWidthRem(lineCount: number): number {
  return gutterDigits(lineCount) * 0.5 + 1.75;
}

/** Example lines shown in the empty input box. */
export const PLACEHOLDER = ['L17110MH1973PLC019786', 'AAA-1234', 'U72900GJ2007PLC105869'].join(
  '\n',
);

/**
 * How many numbers the gutter shows, and whether they belong to the placeholder.
 * While the box is empty its placeholder is visible, so the gutter numbers the placeholder's
 * lines (styled like the placeholder). Real line numbering is unchanged: physicalLineCount().
 */
export function gutterLines(text: string, placeholder = PLACEHOLDER) {
  return text === ''
    ? { count: physicalLineCount(placeholder), isPlaceholder: true }
    : { count: physicalLineCount(text), isPlaceholder: false };
}
