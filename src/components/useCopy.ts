import { useCallback, useEffect, useRef, useState } from 'react';

async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (e.g. permissions denied or insecure context).
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  return ok;
}

/**
 * Copies text and remembers which button did it for 1.5 s, so that button can show "Copied".
 * `onCopied` lets the page announce the result to screen readers.
 */
export function useCopy(onCopied?: (message: string) => void) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    async (text: string, key: string, message = 'Copied to clipboard') => {
      const ok = await writeClipboard(text);
      onCopied?.(ok ? message : 'Copy failed. Select the text and copy it manually.');
      if (!ok) return;
      setCopiedKey(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopiedKey(null), 1500);
    },
    [onCopied],
  );

  return { copiedKey, copy };
}
