/**
 * Duplicate detection on the normalised value across the whole batch (B5).
 * Returns, for each entry, the line of its first occurrence, or null if it is the first.
 * Invalid entries are included: pasting the same typo twice is still a duplicate.
 */
export function findDuplicates(entries: { line: number; normalized: string }[]): (number | null)[] {
  const firstLine = new Map<string, number>();
  return entries.map(({ line, normalized }) => {
    const first = firstLine.get(normalized);
    if (first !== undefined) return first;
    firstLine.set(normalized, line);
    return null;
  });
}
