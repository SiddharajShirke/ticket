import { normalizeStatus, statusMeta } from '../lib/status';
import { humanize } from '../lib/format';
import { Badge } from './Badge';

export function StatusPill({ status }: { status: string | null | undefined }) {
  const m = statusMeta(status);
  return (
    <Badge tone={m.tone} state={normalizeStatus(status)} dot title={status ?? undefined}>
      {m.label}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: string | null | undefined }) {
  if (!priority) return null;
  return <Badge tone={priority}>{humanize(priority)}</Badge>;
}
