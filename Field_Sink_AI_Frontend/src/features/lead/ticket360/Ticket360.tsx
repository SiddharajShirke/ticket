import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, Empty, ErrorState, Icon, KeyValues, Loading, Notice, PriorityBadge, StatusPill, Timeline, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, formatDateTime, formatMoney, humanize, relativeTime } from '../../../lib/format';
import { eventIcon, eventLabel } from '../../shared/events';
import { SeenBefore } from '../../shared/SeenBefore';
import { listApprovals, listExceptions, reasonTone, splitReason } from '../shared/data';
import { CustomerReview } from './CustomerReview';
import { fromBackend } from '../../shared/review';
import { TicketStory } from '../../shared/TicketStory';

async function load360(id: string) {
  const [ticket, timeline, approvals, exceptions] = await Promise.all([
    api.GET('/tickets/{id}', { params: { path: { id } } }).then(unwrap),
    api.GET('/tickets/{id}/timeline', { params: { path: { id }, query: { limit: 100 } } }).then(unwrap),
    listApprovals(),
    listExceptions(),
  ]);
  const events = timeline.items.map(fromBackend).sort((a, b) => b.at.localeCompare(a.at));
  const woIds = [...new Set(events.map((e) => (e.payload as Record<string, unknown> | undefined)?.wo_id).filter((w): w is string => typeof w === 'string'))];
  const feedback = events.find((e) => e.type === 'feedback')?.payload as { rating?: number; comment?: string } | undefined;
  return {
    ticket,
    events,
    woIds,
    feedback,
    approvals: approvals.filter((a) => a.ticket_id === id),
    exceptions: exceptions.filter((e) => e.ticket_id === id),
  };
}

/** An escalated ticket waits for a person: send it on to an engineer. */
function DispatchNotice({ id, onDone }: { id: string; onDone: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const t = unwrap(await api.POST('/tickets/{id}/dispatch', { params: { path: { id } } }));
      if (t.status === 'escalated') setError('No qualified engineer is free for this machine.');
      else toast.success('Offered to an engineer');
      onDone();
    } catch (e) {
      setError(errorMessage(e, 'Could not send the ticket'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Notice tone="warning" icon="alert" title="This ticket is waiting for you">
      <p style={{ margin: '0 0 8px' }}>The assistant could not finish it alone. Read what the customer said, then send it to an engineer.</p>
      {error ? <p className="fs-small">{error}</p> : null}
      <Button icon="check" busy={busy} onClick={() => void send()}>
        Send to an engineer
      </Button>
    </Notice>
  );
}

/**
 * Ticket 360 (FSA-315/316 lead drill-down). API: GET /tickets/{id}, timeline, approvals, exceptions.
 * Customer review (CustomerReview, D-036) shows the customer's rating and review, the 48 h deadline, or the
 * "customer response missing" auto-close flag. Read-only.
 */
export default function Ticket360() {
  const { id = '' } = useParams();
  const load = useCallback(() => load360(id), [id]);
  const data = useApi(load);

  if (data.status === 'loading') return <Loading label="Loading ticket…" />;
  if (data.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load this ticket" detail={data.error} onRetry={data.reload} />
      </div>
    );

  const { ticket, events, woIds, feedback, approvals, exceptions } = data.data;

  return (
    <div className="fs-page">
      <div className="fs-stack-sm">
        <Link to="/lead/board" className="fs-back">
          <Icon name="arrowLeft" size={15} /> Ticket board
        </Link>
        <div className="fs-row-between fs-wrap" style={{ alignItems: 'flex-end' }}>
          <div style={{ minWidth: 0 }}>
            <p className="fs-eyebrow">Ticket 360 · {ticket.ticket_id}</p>
            <h1 className="fs-h1">{ticket.summary ?? 'No summary'}</h1>
            <div className="fs-row fs-wrap" style={{ gap: 8, marginTop: 8 }}>
              <StatusPill status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="fs-muted fs-small">Reported {relativeTime(ticket.created_at)}</span>
            </div>
          </div>
          <Button variant="secondary" icon="refresh" onClick={data.reload}>
            Refresh
          </Button>
        </div>
      </div>

      <div className="fs-card fs-hero">
        <KeyValues
          items={[
            { label: 'Customer', value: ticket.customer_id },
            { label: 'Equipment', value: <code>{ticket.asset_id}</code> },
            { label: 'Fault code', value: ticket.fault_id ? <code>{ticket.fault_id}</code> : 'Not identified' },
            { label: 'Engineer', value: ticket.engineer_name ?? 'Nobody yet' },
            { label: 'Work orders', value: woIds.length ? woIds.join(', ') : 'None yet' },
            { label: 'Reported', value: formatDateTime(ticket.created_at) },
          ]}
        />
      </div>

      {ticket.status === 'escalated' ? <DispatchNotice id={ticket.ticket_id} onDone={data.reload} /> : null}
      <TicketStory ticket={ticket} events={events} />
      <CustomerReview events={events} />

      <div className="fs-split">
        <Card icon="history" title="Timeline" subtitle="Every event on this ticket, newest first">
          {events.length === 0 ? (
            <Empty compact icon="history" message="No events yet." />
          ) : (
            <Timeline
              items={events.map((e) => {
                const p = (e.payload ?? {}) as Record<string, unknown>;
                const detail = [p.reason, p.summary, p.note].find((v) => typeof v === 'string' && v) as string | undefined;
                return {
                  id: e.event_id,
                  icon: eventIcon(e.type),
                  title: eventLabel(e.type, p),
                  meta: `${formatDateTime(e.at)}${typeof p.by === 'string' ? ` · ${p.by}` : typeof p.engineer === 'string' ? ` · ${p.engineer}` : ''}`,
                  body: detail,
                  tone: ['fix_failed', 'customer_not_satisfied', 'approval_rejected', 'escalated'].includes(e.type) ? 'red' : ['signed_off', 'approval_approved'].includes(e.type) ? 'green' : undefined,
                };
              })}
            />
          )}
        </Card>

        <aside className="fs-stack" style={{ gap: 16 }}>
          <Card icon="approve" title="Approvals" padded={approvals.length === 0}>
            {approvals.length === 0 ? (
              <Empty compact icon="approve" message="No approvals for this ticket." />
            ) : (
              <div>
                {approvals.map((a) => (
                  <Link key={a.approval_id} to={`/lead/approvals?open=${a.approval_id}`} className="fs-ticket-row">
                    <div>
                      <div className="fs-row" style={{ gap: 8 }}>
                        <Badge tone="violet">{humanize(a.kind)}</Badge>
                        <StatusPill status={a.status} />
                      </div>
                      <small className="fs-muted">{a.approval_id}</small>
                    </div>
                    {a.est_cost != null ? <span className="fs-money">{formatMoney(a.est_cost)}</span> : null}
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <SeenBefore ticketId={id} />
          <Card icon="alert" title="Exceptions">
            {exceptions.length === 0 ? (
              <Empty compact icon="checkCircle" message="No exceptions on this ticket." />
            ) : (
              <div className="fs-stack-sm">
                {exceptions.map((e) => {
                  const r = splitReason(e.reason);
                  return (
                    <div key={e.exception_id}>
                      <Badge tone={reasonTone(r.label)}>{r.label}</Badge>
                      <p className="fs-small" style={{ margin: '4px 0 0' }}>
                        {r.detail}
                      </p>
                      <small className="fs-muted">{relativeTime(e.at)}</small>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          <Card icon="star" title="Customer feedback">
            {feedback?.rating ? (
              <div>
                <strong style={{ fontSize: 20 }}>{feedback.rating} / 5</strong>
                {feedback.comment ? <p className="fs-small" style={{ margin: '4px 0 0' }}>“{feedback.comment}”</p> : null}
              </div>
            ) : (
              <Empty compact icon="star" message="No feedback yet." />
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
