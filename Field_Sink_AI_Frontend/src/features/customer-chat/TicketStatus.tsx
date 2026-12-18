import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { unwrap } from '../../api/unwrap';
import { Odometer, Badge, Button, Card, ConfirmDialog, ErrorState, Icon, KeyValues, Loading, Notice, StatusPill, Stepper, TextArea, Timeline, useToast } from '../../components';
import { useApi } from '../../hooks/useApi';
import { errorMessage, formatDateTime, relativeTime } from '../../lib/format';
import { NOTIFICATION_EVENT } from '../../lib/notifications';
import { isAwaitingSignoff, isDone } from '../../lib/status';
import { eventIcon, eventLabel } from '../shared/events';
import { TicketStory } from '../shared/TicketStory';
import { flagLabel, reviewState, timeLeft, type ReviewState } from '../shared/review';
import { CUSTOMER_STEPS, customerStatusText, customerStep, hasFeedback, loadTicketView } from './data';
import { ProofPhotos } from './ProofPhotos';

const POLL_MS = 20_000;

/**
 * Ticket status for the customer: progress, proof of work, review and close, or "Fix didn't work" (which reopens the
 * job). Both go to POST /jobs/{wo_id}/review (D-023, D-043). With no answer by the review deadline the backend closes
 * the ticket. The page refreshes on each new notification and polls every 20 s as a fallback.
 */
export default function TicketStatus() {
  const { id = '' } = useParams();
  const load = useCallback(() => loadTicketView(id), [id]);
  const view = useApi(load);
  const [checkedAt, setCheckedAt] = useState(() => Date.now());
  const reload = view.reload;

  // Live updates: a new in-app notification (pushed over SSE by the shell) that names this ticket refreshes the page
  // at once. Polling every 20 s is the fallback when the stream is down.
  useEffect(() => {
    const onNote = (e: Event) => {
      const n = (e as CustomEvent<components['schemas']['Notification']>).detail;
      if (n?.text?.includes(id)) {
        reload();
        setCheckedAt(Date.now());
      }
    };
    window.addEventListener(NOTIFICATION_EVENT, onNote);
    return () => window.removeEventListener(NOTIFICATION_EVENT, onNote);
  }, [id, reload]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') {
        reload();
        setCheckedAt(Date.now());
      }
    }, POLL_MS);
    return () => clearInterval(t);
  }, [reload]);

  if (view.status === 'loading') return <Loading label="Loading your ticket…" />;
  if (view.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load this ticket" detail={view.error} onRetry={view.reload} />
      </div>
    );

  const { ticket, events } = view.data;
  const review = reviewState(events);
  const waiting = isAwaitingSignoff(ticket.status) && review?.outcome === 'waiting' && review.wo_id ? review : null;
  const step = customerStep(ticket.status);
  const refresh = () => {
    reload();
    setCheckedAt(Date.now());
  };

  return (
    <div className="fs-page">
      <div className="fs-stack-sm">
        <Link to="/customer/tickets" className="fs-back">
          <Icon name="arrowLeft" size={15} /> My tickets
        </Link>
        <div className="fs-row-between fs-wrap" style={{ alignItems: 'flex-end' }}>
          <div style={{ minWidth: 0 }}>
            <p className="fs-eyebrow">Ticket {ticket.ticket_id}</p>
            <h1 className="fs-h1">{ticket.summary ?? 'Service request'}</h1>
            <div className="fs-row fs-wrap" style={{ gap: 8, marginTop: 8 }}>
              <StatusPill status={ticket.status} />
              <span className="fs-muted fs-small">Reported {formatDateTime(ticket.created_at)}</span>
            </div>
          </div>
          <span className="fs-row fs-muted fs-small" style={{ gap: 8 }}>
            Updated {relativeTime(new Date(checkedAt).toISOString())}
            <Button variant="ghost" size="sm" icon="refresh" onClick={refresh}>
              Refresh
            </Button>
          </span>
        </div>
      </div>

      <div className="fs-card fs-card-pad">
        <Stepper label="Ticket progress" current={step} steps={CUSTOMER_STEPS} />
        <p className="sr-only">
          Step {Math.min(step + 1, CUSTOMER_STEPS.length)} of {CUSTOMER_STEPS.length}
        </p>
      </div>

      <div className="fs-split">
        <div className="fs-stack" style={{ gap: 16 }}>
          <Notice tone={isAwaitingSignoff(ticket.status) ? 'warning' : isDone(ticket.status) ? 'success' : 'info'} title="Where your ticket is">
            {customerStatusText(ticket.status)}
          </Notice>

          {waiting ? (
            <ReviewCard ticketId={ticket.ticket_id} review={waiting} onDone={refresh} />
          ) : isAwaitingSignoff(ticket.status) ? (
            <Notice tone="neutral" title="Review details are not available yet">
              The engineer has finished, but the details have not reached this screen. Refresh in a moment; if it persists, reply in the support chat.
            </Notice>
          ) : null}

          {isDone(ticket.status) && review?.outcome === 'auto_closed' ? (
            <Notice tone="warning" title="Closed automatically">
              We did not hear back from you within the review window, so this ticket was closed automatically ({flagLabel(review.flag).toLowerCase()}). If something is still wrong, start a new request in the support chat.
            </Notice>
          ) : null}

          {isDone(ticket.status) ? <FeedbackCard ticketId={ticket.ticket_id} given={hasFeedback(events) || review?.outcome === 'customer_closed'} review={review} onDone={refresh} /> : null}

          <TicketStory ticket={ticket} events={events} />

          <Card icon="history" title="Activity" subtitle="Every update on your ticket">
            {events.length === 0 ? (
              <p className="fs-muted fs-small">No updates yet.</p>
            ) : (
              <Timeline
                items={[...events].reverse().map((e) => ({
                  id: e.event_id,
                  icon: eventIcon(e.type),
                  title: eventLabel(e.type, e.payload as Record<string, unknown>),
                  meta: formatDateTime(e.at),
                  tone: e.type === 'customer_not_satisfied' || e.type === 'fix_failed' ? 'danger' : e.type === 'auto_closed' ? 'amber' : e.type === 'customer_closed' || e.type === 'signed_off' ? 'green' : undefined,
                }))}
              />
            )}
          </Card>
        </div>

        <aside className="fs-stack fs-sticky" style={{ gap: 16 }}>
          <Card icon="ticket" title="Ticket details">
            <KeyValues
              items={[
                { label: 'Ticket', value: ticket.ticket_id },
                { label: 'Equipment', value: <code>{ticket.asset_id}</code> },
                { label: 'Reported', value: formatDateTime(ticket.created_at) },
                { label: 'Status', value: <StatusPill status={ticket.status} /> },
              ]}
            />
          </Card>
          <Card icon="chat" title="Need to add something?">
            <p className="fs-muted fs-small" style={{ marginTop: 0 }}>
              Send more details or photos in the support chat and they are added to your request.
            </p>
            <Link to="/customer" className="fs-btn fs-btn-secondary fs-btn-sm">
              <Icon name="chat" size={15} /> Open support chat
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}

function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="fs-rating" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-pressed={value >= n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)}>
          <Icon name="star" size={18} />
        </button>
      ))}
    </div>
  );
}

function ReviewCard({ ticketId, review, onDone }: { ticketId: string; review: ReviewState; onDone: () => void }) {
  const toast = useToast();
  const now = useNow();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFixed, setNotFixed] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) return;
    setBusy(true);
    setError(null);
    try {
      unwrap(await api.POST('/jobs/{id}/review', { params: { path: { id: review.wo_id! } }, body: { stars: rating, fixed: true, ...(comment.trim() ? { text: comment.trim() } : {}) } }));
      toast.success('Ticket closed', 'Thank you for your review.');
      onDone();
    } catch (err) {
      setError(errorMessage(err, 'Your review could not be sent.'));
    } finally {
      setBusy(false);
    }
  }

  async function report() {
    setReasonTouched(true);
    if (!rating || !reason.trim() || !review.wo_id) return;
    setReportBusy(true);
    setReportError(null);
    try {
      unwrap(await api.POST('/jobs/{id}/review', { params: { path: { id: review.wo_id } }, body: { stars: rating, fixed: false, text: reason.trim() } }));
      setNotFixed(false);
      toast.info('Thanks for telling us', 'Your ticket stays open and the service team has been alerted.');
      onDone();
    } catch (err) {
      setReportError(errorMessage(err, 'Could not send your report.'));
    } finally {
      setReportBusy(false);
    }
  }

  return (
    <Card icon="star" title="Review and close your ticket" subtitle={`Engineer finished ${relativeTime(review.requestedAt)} · ticket ${ticketId}`}>
      <div className="fs-stack">
        <div className="fs-code-notice" aria-label="Review deadline">
          <span className="fs-code-notice-ico">
            <Icon name="clock" size={18} />
          </span>
          <div style={{ minWidth: 0 }}>
            <strong>{review.dueAt ? `Please respond by ${formatDateTime(review.dueAt)}` : 'Please respond within 48 hours'}</strong>
            <p>If we don&apos;t hear from you in time, the ticket closes automatically and is flagged &ldquo;customer response missing&rdquo;.</p>
            {review.dueAt ? <small>{timeLeft(review.dueAt, now)}</small> : null}
          </div>
        </div>

        <div className="fs-proof" aria-label="Work done">
          <strong style={{ fontSize: 13 }}>What the engineer reported</strong>
          <KeyValues
            items={[
              { label: 'Engineer', value: review.engineer_name ?? 'Not provided' },
              { label: 'Finished', value: formatDateTime(review.requestedAt) },
              { label: 'Work order', value: review.wo_id ?? '—' },
            ]}
          />
          <ProofPhotos ticketId={ticketId} />
          <div>
            <div className="fs-label">Work done</div>
            <p style={{ margin: '4px 0 0' }}>{review.summary ?? 'No summary was provided.'}</p>
          </div>
          <div>
            <div className="fs-label">Parts used</div>
            {review.parts_used.length ? (
              <ul className="fs-list fs-small" style={{ marginTop: 4 }}>
                {review.parts_used.map((p, i) => (
                  <li key={`${p.part_no ?? p.name}-${i}`}>
                    {p.name ?? p.part_no} {p.qty ? `× ${p.qty}` : ''}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fs-muted fs-small" style={{ margin: '4px 0 0' }}>
                No parts were listed.
              </p>
            )}
          </div>
        </div>

        <form className="fs-stack-sm" onSubmit={submit}>
          <div>
            <div className="fs-label">Your rating</div>
            <Stars value={rating} onChange={setRating} />
          </div>
          <TextArea label="Your review (optional)" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="How was the visit? Anything we should know?" />
          {error ? (
            <Notice tone="danger" title="Could not close the ticket">
              {error}
            </Notice>
          ) : null}
          <div className="fs-row fs-wrap" style={{ gap: 10 }}>
            <Button type="submit" icon="checkCircle" busy={busy} disabled={!rating}>
              Submit review and close ticket
            </Button>
            <Button variant="danger-outline" icon="thumbDown" onClick={() => setNotFixed(true)} disabled={busy || !rating}>
              Fix didn&apos;t work
            </Button>
          </div>
          <p className="fs-hint">Choose a rating first. Submitting closes the job and sends your review to the service lead.</p>
        </form>
      </div>

      <ConfirmDialog
        open={notFixed}
        title="Tell us what is still wrong"
        description="Your ticket stays open and the service team is alerted straight away."
        confirmLabel="Send report"
        tone="danger"
        busy={reportBusy}
        onConfirm={() => void report()}
        onCancel={() => setNotFixed(false)}
      >
        <TextArea
          label="What is still wrong?"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          onBlur={() => setReasonTouched(true)}
          rows={4}
          placeholder="For example: the noise came back after ten minutes"
          error={reasonTouched && !reason.trim() ? 'Please describe the problem.' : undefined}
          required
        />
        {reportError ? (
          <div style={{ marginTop: 10 }}>
            <Notice tone="danger">{reportError}</Notice>
          </div>
        ) : null}
      </ConfirmDialog>
    </Card>
  );
}

function FeedbackCard({ ticketId, given, review, onDone }: { ticketId: string; given: boolean; review: ReviewState | null; onDone: () => void }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (given)
    return (
      <Card icon="star" title="Your review">
        <div className="fs-stack-sm">
          {review?.rating ? (
            <div className="fs-row" style={{ gap: 8 }}>
              <strong style={{ fontSize: 18 }}>
                <Odometer value={review.rating} format={(n) => `${n} / 5`} />
              </strong>
              <Badge tone="success">Ticket closed by you</Badge>
            </div>
          ) : null}
          {review?.comment ? <p className="fs-small" style={{ margin: 0 }}>&ldquo;{review.comment}&rdquo;</p> : null}
          <p className="fs-muted fs-small" style={{ margin: 0 }}>
            Thanks for your feedback. It has been shared with the service lead.
          </p>
        </div>
      </Card>
    );

  async function submit() {
    if (!rating) return;
    setBusy(true);
    setError(null);
    try {
      unwrap(await api.POST('/tickets/{id}/feedback', { params: { path: { id: ticketId } }, body: { rating, ...(comment.trim() ? { comment: comment.trim() } : {}) } }));
      toast.success('Feedback sent', 'Thank you for rating our service.');
      onDone();
    } catch (e) {
      setError(errorMessage(e, 'Could not send your feedback.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card icon="star" title="How did we do?" subtitle="Rate the service for this ticket">
      <div className="fs-stack-sm">
        <Stars value={rating} onChange={setRating} />
        <TextArea label="Anything to add? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} rows={3} />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <div>
          <Button onClick={() => void submit()} busy={busy} disabled={!rating}>
            Send feedback
          </Button>
        </div>
      </div>
    </Card>
  );
}
