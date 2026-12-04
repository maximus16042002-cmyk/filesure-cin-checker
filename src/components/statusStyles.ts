import { CircleAlert, CircleCheck, CircleQuestionMark, CircleX, Info } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Severity, Status } from '../lib/types';

/** Visual treatment per status. Colours come from the tokens in index.css. */
export const STATUS_STYLE: Record<
  Status,
  { icon: LucideIcon; text: string; soft: string; border: string; dot: string }
> = {
  valid: {
    icon: CircleCheck,
    text: 'text-valid',
    soft: 'bg-valid-soft',
    border: 'border-valid/30',
    dot: 'bg-valid',
  },
  valid_with_notes: {
    icon: CircleAlert,
    text: 'text-warn',
    soft: 'bg-warn-soft',
    border: 'border-warn/30',
    dot: 'bg-warn',
  },
  needs_review: {
    icon: CircleQuestionMark,
    text: 'text-review',
    soft: 'bg-review-soft',
    border: 'border-review/30',
    dot: 'bg-review',
  },
  invalid: {
    icon: CircleX,
    text: 'text-invalid',
    soft: 'bg-invalid-soft',
    border: 'border-invalid/30',
    dot: 'bg-invalid',
  },
};

export const SEVERITY_STYLE: Record<Severity, { icon: LucideIcon; text: string }> = {
  error: { icon: CircleX, text: 'text-invalid' },
  review: { icon: CircleQuestionMark, text: 'text-review' },
  warning: { icon: CircleAlert, text: 'text-warn' },
  info: { icon: Info, text: 'text-muted' },
};
