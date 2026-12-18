import { Icon } from '../../components';
import { slaClock } from '../../lib/format';

/** SLA countdown from VisitPack.sla_due_at. The due time is computed by the backend, never by the UI. */
export function SlaBadge({ due, now, compact }: { due: string | null | undefined; now: number; compact?: boolean }) {
  const sla = slaClock(due, now);
  if (!sla) {
    return (
      <span className="fs-sla fs-sla-none">
        <Icon name="clock" size={14} /> {compact ? 'No SLA' : 'No SLA due time'}
      </span>
    );
  }
  const cls = sla.overdue ? 'fs-sla-bad' : sla.urgent ? 'fs-sla-warn' : 'fs-sla-ok';
  return (
    <span className={`fs-sla ${cls}`} role="timer" aria-label={`SLA ${sla.text}`}>
      <Icon name="clock" size={14} /> SLA {sla.text}
    </span>
  );
}
