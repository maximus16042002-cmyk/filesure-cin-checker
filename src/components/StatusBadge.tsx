import { STATUS_LABEL } from '../lib/presentation';
import type { Status } from '../lib/types';
import { STATUS_STYLE } from './statusStyles';

export function StatusBadge({ status }: { status: Status }) {
  const s = STATUS_STYLE[status];
  const Icon = s.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${s.text} ${s.soft} ${s.border}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}
