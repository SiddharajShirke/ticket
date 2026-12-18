import { useEffect, useState } from 'react';
import type { components } from '../../../api/generated/schema';
import { Badge, Card, KeyValues, Timeline } from '../../../components';
import { formatDateTime, relativeTime } from '../../../lib/format';
import { REVIEW_EVENT_TYPES, flagLabel, reviewState, timeLeft } from '../../shared/review';

type TicketEvent = components['schemas']['TicketEvent'];
type P = { wo_id?: string; summary?: string; reason?: string; rating?: number; comment?: string; flag?: string };

/**
 * Customer review for the Service Lead (D-036, 8 Dec 2026: no email, no OTP). The engineer finishes the job, the
 * customer gets an in-app notification and reviews, rates and closes the ticket, or reports "Fix didn't work". With no
 * response in 48 h the backend closes the ticket with the flag "customer_response_missing".
 * Built only from GET /tickets/{id}/timeline. Read-only: the lead sees the customer's input; the lead does not close here.
 */
export function CustomerReview({ events }: { events: TicketEvent[] }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  const st = reviewState(events);
  if (!st) return null;
  const rows = events.filter((e) => REVIEW_EVENT_TYPES.includes(e.type));

  const badge =
    st.outcome === 'customer_closed'
      ? { tone: 'success' as const, label: 'Reviewed and closed by the customer' }
      : st.outcome === 'auto_closed'
        ? { tone: 'danger' as const, label: `Closed automatically: ${flagLabel(st.flag).toLowerCase()}` }
        : st.outcome === 'fix_failed'
          ? { tone: 'danger' as const, label: "Fix didn't work: job reopened" }
          : { tone: 'warning' as const, label: st.dueAt ? `Waiting for the customer's review · auto-closes in ${timeLeft(st.dueAt, now).replace(/ left$/, '')}` : "Waiting for the customer's review" };

  return (
    <Card icon="star" title="Customer review" subtitle="What the customer said when the engineer finished. Tracked from the ticket timeline.">
      <div className="fs-stack-sm">
        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
          <Badge tone={badge.tone}>{badge.label}</Badge>
          {st.outcome === 'auto_closed' ? <Badge tone="warning">Flag: {flagLabel(st.flag)}</Badge> : null}
        </div>
        <KeyValues
          items={[
            { label: 'Job finished', value: <span title={formatDateTime(st.requestedAt)}>{relativeTime(st.requestedAt)}</span> },
            { label: 'Engineer', value: st.engineer_name ?? '—' },
            { label: 'Work order', value: st.wo_id ?? '—' },
            { label: 'Respond by', value: st.dueAt ? formatDateTime(st.dueAt) : 'Not sent by the backend' },
            { label: 'Rating', value: st.rating ? `${st.rating} / 5` : st.outcome === 'auto_closed' ? 'None (no response)' : '—' },
            { label: 'Closed', value: st.closedAt ? formatDateTime(st.closedAt) : '—' },
          ]}
        />
        {st.comment ? (
          <blockquote className="fs-small" style={{ margin: 0, paddingLeft: 10, borderLeft: '3px solid var(--line)' }} aria-label="Customer review">
            &ldquo;{st.comment}&rdquo;
          </blockquote>
        ) : null}
        <Timeline
          items={rows.map((e) => {
            const x = (e.payload ?? {}) as P;
            const title =
              e.type === 'signoff_requested'
                ? 'Job finished: customer asked to review and close'
                : e.type === 'customer_closed' || e.type === 'signed_off'
                  ? `Customer reviewed and closed the ticket${typeof x.rating === 'number' ? ` (${x.rating}/5)` : ''}`
                  : e.type === 'auto_closed'
                    ? `Closed automatically: ${flagLabel(x.flag).toLowerCase()}`
                    : e.type === 'customer_not_satisfied'
                      ? "Customer reported: fix didn't work"
                      : "Engineer reported: fix didn't work";
            return {
              id: e.event_id,
              icon: e.type === 'customer_closed' || e.type === 'signed_off' ? 'checkCircle' : e.type === 'signoff_requested' ? 'bell' : e.type === 'auto_closed' ? 'clock' : 'thumbDown',
              title,
              meta: formatDateTime(e.at),
              body: x.reason ?? x.comment ?? (e.type === 'signoff_requested' ? x.summary : undefined),
              tone: e.type === 'customer_closed' || e.type === 'signed_off' ? 'green' : e.type === 'signoff_requested' || e.type === 'auto_closed' ? 'amber' : 'red',
            };
          })}
        />
      </div>
    </Card>
  );
}
