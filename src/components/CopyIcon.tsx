import { Check, Copy } from 'lucide-react';

/** Copy icon that briefly turns into a check mark after copying. */
export function CopyIcon({ copied }: { copied: boolean }) {
  return copied ? (
    <Check className="size-4 text-valid" aria-hidden="true" />
  ) : (
    <Copy className="size-4" aria-hidden="true" />
  );
}
