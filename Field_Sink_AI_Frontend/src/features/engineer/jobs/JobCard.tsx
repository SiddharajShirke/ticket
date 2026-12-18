import { Link } from 'react-router-dom';
import { Icon, PriorityBadge, StatusPill } from '../../../components';
import { formatDateTime, formatHours } from '../../../lib/format';
import { isAwaitingSignoff } from '../../../lib/status';
import type { JobRow } from '../data';
import { SlaBadge } from '../SlaBadge';

export function JobCard({ row, now }: { row: JobRow; now: number }) {
  const { wo, ticket, pack } = row;
  const priority = pack?.priority ?? ticket?.priority;
  const title = ticket?.summary ?? `Work order ${wo.wo_id}`;
  return (
    <Link to={`/engineer/jobs/${wo.wo_id}`} className="fs-card fs-card-interactive" aria-label={`${title}, ${wo.wo_id}`}>
      <article className="fs-job-card">
        <div className="fs-job-card-top">
          <div className="fs-job-ids">
            <span className="fs-mono">{wo.ticket_id}</span>
            <span className="fs-sep">/</span>
            <span className="fs-mono">{wo.wo_id}</span>
          </div>
          <PriorityBadge priority={priority} />
        </div>
        <h2 className="fs-job-title">{title}</h2>
        <div className="fs-meta-grid">
          <div className="fs-meta">
            <Icon name="cpu" size={15} />
            <span>
              <span className="fs-meta-label">Asset</span>
              <span className="fs-meta-value fs-mono">{ticket?.asset_id ?? '—'}</span>
            </span>
          </div>
          <div className="fs-meta">
            <Icon name="calendar" size={15} />
            <span>
              <span className="fs-meta-label">Visit</span>
              <span className="fs-meta-value">{formatDateTime(wo.scheduled_at)}</span>
            </span>
          </div>
          <div className="fs-meta">
            <Icon name="history" size={15} />
            <span>
              <span className="fs-meta-label">Estimate</span>
              <span className="fs-meta-value">{formatHours(wo.est_hours ?? pack?.est_hours)}</span>
            </span>
          </div>
          <div className="fs-meta">
            <Icon name="alert" size={15} />
            <span>
              <span className="fs-meta-label">Fault code</span>
              <span className="fs-meta-value fs-mono">{ticket?.fault_id ?? 'Not diagnosed'}</span>
            </span>
          </div>
        </div>
        <div className="fs-job-foot">
          <StatusPill status={wo.status} />
          {isAwaitingSignoff(wo.status) ? (
            <span className="fs-sla fs-sla-warn">
              <Icon name="clock" size={14} /> Waiting for customer
            </span>
          ) : pack ? (
            <SlaBadge due={pack.sla_due_at} now={now} compact />
          ) : (
            <span className="fs-link fs-small">
              Open job <Icon name="arrowRight" size={13} style={{ verticalAlign: '-2px' }} />
            </span>
          )}
        </div>
      </article>
    </Link>
  );
}
