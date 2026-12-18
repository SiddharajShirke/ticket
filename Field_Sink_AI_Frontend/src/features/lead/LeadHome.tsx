import { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { useSession } from '../../app/providers/session';
import { Odometer, Badge, Button, Card, Empty, ErrorState, Icon, Loading, PageHeader, StatTile, StatusPill } from '../../components';
import { useApi } from '../../hooks/useApi';
import { useNow } from '../../hooks/useNow';
import { formatMoney, humanize, relativeTime } from '../../lib/format';
import { isAwaitingSignoff, isDone, statusMeta } from '../../lib/status';
import { listApprovals, listAudit, listExceptions, listTickets, reasonTone, splitReason, ticketsById } from './shared/data';
import { WeeklyReport } from './reports/WeeklyReport';

const TONE_VAR: Record<string, string> = { neutral: 'var(--muted-2)', brand: 'var(--brand)', success: 'var(--green)', warning: 'var(--amber)', danger: 'var(--red)', violet: 'var(--violet)', info: 'var(--blue)' };

async function loadOverview() {
  const [board, approvals, exceptions, atRisk, audit, metrics] = await Promise.all([
    api.GET('/lead/board').then(unwrap),
    listApprovals('pending'),
    listExceptions(),
    listTickets({ sla_risk: true }),
    listAudit(1),
    api.GET('/lead/metrics').then(unwrap),
  ]);
  const tickets = await ticketsById(approvals.slice(0, 4).map((a) => a.ticket_id));
  return { board, approvals, exceptions, atRisk, audit, metrics, tickets };
}

/**
 * Service Lead overview. Every number is a count of records returned by the API (board, approvals,
 * exceptions, SLA-risk filter, audit); nothing is estimated in the browser. Quality numbers come from
 * GET /lead/metrics, which counts them in the database.
 */
export default function LeadHome() {
  const { user } = useSession();
  const navigate = useNavigate();
  const load = useCallback(() => loadOverview(), []);
  const data = useApi(load);
  const now = useNow();

  if (data.status === 'loading') return <Loading label="Loading the overview…" variant="cards" />;
  if (data.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load the overview" detail={data.error} onRetry={data.reload} />
      </div>
    );

  const { board, approvals, exceptions, atRisk, audit, metrics, tickets } = data.data;
  const columns = board.columns.filter((c) => !isDone(c.status));
  const open = columns.reduce((n, c) => n + c.tickets.length, 0);
  const max = Math.max(1, ...columns.map((c) => c.tickets.length));
  const signoff = board.columns.filter((c) => isAwaitingSignoff(c.status)).flatMap((c) => c.tickets);
  const overdue = approvals.filter((a) => a.due_at && new Date(a.due_at).getTime() < now).length;
  const first = user?.name?.split(/\s+/)[0];

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Operations"
        title={first ? `Good to see you, ${first}` : 'Overview'}
        description="Live state of tickets, decisions waiting for you and anything the AI flagged."
        actions={
          <>
            <Button variant="secondary" icon="refresh" onClick={data.reload}>
              Refresh
            </Button>
            <Link to="/lead/board" className="fs-btn fs-btn-primary">
              <Icon name="board" size={16} /> Open ticket board
            </Link>
          </>
        }
      />

      <div className="fs-grid-4">
        <StatTile label="Open tickets" value={open} icon="ticket" foot={`Across ${columns.filter((c) => c.tickets.length).length} statuses`} onClick={() => navigate('/lead/board')} />
        <StatTile
          label="Waiting for approval"
          value={approvals.length}
          icon="approve"
          tone="violet"
          foot={overdue ? `${overdue} past due` : 'None past due'}
          onClick={() => navigate('/lead/approvals')}
        />
        <StatTile label="SLA at risk" value={atRisk.length} icon="clock" tone={atRisk.length ? 'warning' : 'success'} foot="From the SLA watch" onClick={() => navigate('/lead/board?sla=1')} />
        <StatTile label="Exceptions" value={exceptions.length} icon="alert" tone={exceptions.length ? 'danger' : 'success'} foot="Need a person" onClick={() => navigate('/lead/escalations')} />
      </div>

      <div className="fs-split">
        <div className="fs-stack" style={{ gap: 16 }}>
          <Card
            icon="approve"
            title="Needs your decision"
            subtitle="Work orders above the cost threshold and knowledge-base entries"
            actions={
              <Link to="/lead/approvals" className="fs-link fs-small">
                View queue
              </Link>
            }
            padded={false}
          >
            {approvals.length === 0 ? (
              <Empty compact icon="approve" message="Nothing is waiting for your approval." />
            ) : (
              <div>
                {approvals.slice(0, 4).map((a) => {
                  const t = tickets.get(a.ticket_id);
                  const late = a.due_at && new Date(a.due_at).getTime() < now;
                  return (
                    <Link key={a.approval_id} to={`/lead/approvals?open=${a.approval_id}`} className="fs-ticket-row">
                      <div style={{ minWidth: 0 }}>
                        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
                          <strong style={{ color: 'var(--ink)' }}>{t?.summary ?? a.ticket_id}</strong>
                          <Badge tone="violet">{humanize(a.kind)}</Badge>
                        </div>
                        <p className="fs-muted fs-small" style={{ margin: '3px 0 0' }}>
                          {a.ticket_id}
                          {a.due_at ? ` · ${late ? 'Overdue' : 'Due'} ${relativeTime(a.due_at)}` : ''}
                        </p>
                      </div>
                      <span className="fs-row" style={{ gap: 10 }}>
                        {a.est_cost != null ? <strong style={{ fontVariantNumeric: 'tabular-nums' }}><Odometer value={a.est_cost} format={formatMoney} /></strong> : null}
                        <Icon name="chevronRight" size={18} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          <Card
            icon="star"
            title="Waiting for customer review"
            subtitle="Job finished. The customer reviews, rates and closes the ticket in the app. With no response in 48 hours it closes automatically and is flagged in Exceptions."
            actions={
              <Link to="/lead/board" className="fs-link fs-small">
                Board
              </Link>
            }
            padded={false}
          >
            {signoff.length === 0 ? (
              <Empty compact icon="star" message="No tickets are waiting for a customer review." />
            ) : (
              <div>
                {signoff.slice(0, 5).map((t) => (
                  <Link key={t.ticket_id} to={`/lead/tickets/${t.ticket_id}`} className="fs-ticket-row">
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ color: 'var(--ink)' }}>{t.summary ?? t.ticket_id}</strong>
                      <p className="fs-muted fs-small" style={{ margin: '3px 0 0' }}>
                        {t.ticket_id} · {t.customer_id}
                      </p>
                    </div>
                    <span className="fs-row" style={{ gap: 10 }}>
                      <span className="fs-btn fs-btn-secondary fs-btn-sm">Track</span>
                      <Icon name="chevronRight" size={18} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card
            icon="alert"
            title="Exceptions"
            subtitle="Low confidence, refused requests, SLA risk and failed fixes"
            actions={
              <Link to="/lead/escalations" className="fs-link fs-small">
                Open escalations
              </Link>
            }
            padded={false}
          >
            {exceptions.length === 0 ? (
              <Empty compact icon="checkCircle" message="No exceptions. The AI has nothing waiting for a person." />
            ) : (
              <div>
                {exceptions.slice(0, 5).map((e) => {
                  const r = splitReason(e.reason);
                  return (
                    <Link key={e.exception_id} to={`/lead/tickets/${e.ticket_id}`} className="fs-ticket-row">
                      <div style={{ minWidth: 0 }}>
                        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
                          <Badge tone={reasonTone(r.label)}>{r.label}</Badge>
                          <span className="fs-muted fs-small">
                            {e.ticket_id} · {relativeTime(e.at)}
                          </span>
                        </div>
                        <p style={{ margin: '4px 0 0', fontSize: 13.5 }}>{r.detail}</p>
                      </div>
                      <Icon name="chevronRight" size={18} />
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <aside className="fs-stack" style={{ gap: 16 }}>
          <Card icon="layers" title="Pipeline" subtitle="Open tickets by status">
            {columns.length === 0 ? (
              <Empty compact icon="layers" message="No open tickets." />
            ) : (
              <ul className="fs-pipeline" aria-label="Open tickets by status">
                {columns.map((c) => (
                  <li key={c.status}>
                    <span className="fs-row" style={{ gap: 8, minWidth: 0 }}>
                      <StatusPill status={c.status} />
                    </span>
                    <span className="fs-pipeline-bar" aria-hidden="true">
                      <span style={{ width: `${(c.tickets.length / max) * 100}%`, minWidth: c.tickets.length ? 6 : 0, background: TONE_VAR[statusMeta(c.status).tone] ?? 'var(--blue)' }} />
                    </span>
                    <strong>{c.tickets.length}</strong>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card
            icon="history"
            title="Recent changes"
            subtitle="Audited actions by the AI and people"
            actions={
              <Link to="/lead/escalations?tab=audit" className="fs-link fs-small">
                Audit log
              </Link>
            }
          >
            {audit.length === 0 ? (
              <Empty compact icon="history" message="No audited changes yet." />
            ) : (
              <ul className="fs-audit-mini">
                {audit.slice(0, 5).map((a) => (
                  <li key={a.audit_id}>
                    <span className={`fs-dot ${a.actor.startsWith('agent:') ? 'fs-dot-ai' : ''}`} />
                    <span style={{ minWidth: 0 }}>
                      <strong>{humanize(a.action.replace(/[.:]/g, ' '))}</strong>
                      <small className="fs-muted">
                        {a.actor.startsWith('agent:') ? `AI ${humanize(a.actor.slice(6))}` : a.actor} · {relativeTime(a.at)}
                      </small>
                    </span>
                    {a.undoable ? <Badge tone="neutral">Undoable</Badge> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card icon="chart" title="Quality" subtitle="Counted from closed jobs">
            {metrics.closed_jobs === 0 && metrics.ratings === 0 ? (
              <Empty compact icon="chart" message="No closed jobs yet." />
            ) : (
              <div className="fs-grid-2">
                <StatTile label="Jobs closed" value={metrics.closed_jobs} icon="checkCircle" tone="success" />
                <StatTile label="Fixed first time" value={metrics.first_time_fix_rate == null ? '—' : `${Math.round(metrics.first_time_fix_rate * 100)}%`} icon="repeat" />
                <StatTile label="Customer rating" value={metrics.average_rating == null ? '—' : `${metrics.average_rating.toFixed(1)} / 5`} icon="star" foot={`${metrics.ratings} ratings`} />
                <StatTile label="Hours to close" value={metrics.average_hours_to_close ?? '—'} icon="clock" />
              </div>
            )}
          </Card>
          <WeeklyReport />
        </aside>
      </div>
    </div>
  );
}
