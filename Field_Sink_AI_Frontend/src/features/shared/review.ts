/**
 * Customer review and close (decision D-036, 8 Dec 2026). Read-only helpers shared by the customer, engineer and
 * Service Lead screens. Everything is derived from the ticket timeline (GET /tickets/{id}/timeline); no rule is
 * decided here. The backend owns the 48-hour window and the auto-close job.
 *
 * Timeline events the screens read (README_BACKEND_INTEGRATION.md §6):
 *  - signoff_requested  {wo_id, review_due_at, engineer_name, summary, parts_used}  engineer finished the job
 *  - customer_closed    {wo_id, rating, comment}                                    customer reviewed and closed
 *  - auto_closed        {wo_id, flag: "customer_response_missing", review_due_at}   backend job closed it after the window
 *  - customer_not_satisfied {wo_id, reason}                                         customer tapped "Fix didn't work"
 *  - feedback           {rating, comment}                                           written by POST /tickets/{id}/feedback
 */
import type { components } from '../../api/generated/schema';

type TicketEvent = components['schemas']['TicketEvent'];

export const RESPONSE_MISSING_FLAG = 'customer_response_missing';
export const REVIEW_EVENT_TYPES = ['signoff_requested', 'customer_closed', 'auto_closed', 'customer_not_satisfied', 'fix_failed', 'signed_off'];

export type ReviewOutcome = 'waiting' | 'customer_closed' | 'auto_closed' | 'fix_failed';

export interface ReviewState {
  outcome: ReviewOutcome;
  wo_id: string | null;
  requestedAt: string;
  /** Deadline sent by the backend in the signoff_requested payload. Null when the backend did not send one. */
  dueAt: string | null;
  engineer_name?: string;
  summary?: string;
  parts_used: { name?: string; part_no?: string; qty?: number }[];
  closedAt?: string;
  rating?: number;
  comment?: string;
  flag?: string;
  reason?: string;
  requests: number;
}

const rec = (e: TicketEvent) => (e.payload ?? {}) as Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

/**
 * The backend records state changes as `status.<state>` events. The screens read the names below, so this is the one
 * place that translates between them. Events that are already in the screens' wording pass through unchanged.
 */
export function fromBackend(e: TicketEvent): TicketEvent {
  const p = rec(e);
  const as = (type: string, extra: Record<string, unknown> = {}) => ({ ...e, type, payload: { ...p, ...extra } }) as TicketEvent;
  if (e.type === 'ticket.created') return as('created');
  if (e.type === 'fix.failed') return as('fix_failed');
  if (e.type === 'status.awaiting_review') return as('signoff_requested', { review_due_at: p.deadline_at });
  if (e.type === 'status.closed' && p.by === 'customer') return as('customer_closed', { rating: p.stars, comment: p.text });
  if (e.type === 'status.closed' && p.by === 'system') return as('auto_closed', { flag: RESPONSE_MISSING_FLAG });
  if (e.type === 'status.in_progress' && p.fixed === false) return as('customer_not_satisfied', { reason: p.text });
  if (e.type.startsWith('status.')) return as('status_changed', { status: e.type.slice('status.'.length) });
  return e;
}

/** The latest review round on a ticket (from the last signoff_requested event), or null if there has been none. */
export function reviewState(events: TicketEvent[]): ReviewState | null {
  const sorted = events.map(fromBackend).sort((a, b) => a.at.localeCompare(b.at));
  let st = null as ReviewState | null;
  for (const e of sorted) {
    const p = rec(e);
    if (e.type === 'signoff_requested') {
      st = {
        outcome: 'waiting',
        wo_id: str(p.wo_id) ?? null,
        requestedAt: e.at,
        dueAt: str(p.review_due_at) ?? null,
        engineer_name: str(p.engineer_name),
        summary: str(p.summary),
        parts_used: Array.isArray(p.parts_used) ? (p.parts_used as ReviewState['parts_used']) : [],
        requests: (st?.requests ?? 0) + 1,
      };
    } else if (!st) {
      continue;
    } else if (e.type === 'customer_closed' || e.type === 'signed_off') {
      st = { ...st, outcome: 'customer_closed', closedAt: e.at, rating: typeof p.rating === 'number' ? p.rating : st.rating, comment: str(p.comment) ?? st.comment };
    } else if (e.type === 'auto_closed') {
      st = { ...st, outcome: 'auto_closed', closedAt: e.at, flag: str(p.flag) ?? RESPONSE_MISSING_FLAG };
    } else if (e.type === 'customer_not_satisfied' || e.type === 'fix_failed') {
      st = { ...st, outcome: 'fix_failed', reason: str(p.reason) };
    } else if (e.type === 'feedback' && st.outcome !== 'waiting') {
      st = { ...st, rating: typeof p.rating === 'number' ? p.rating : st.rating, comment: str(p.comment) ?? st.comment };
    }
  }
  return st;
}

/** "1 day 4 h left", "3 h 20 min left", "12 min left" or "Time is up". Display only. */
export function timeLeft(dueAt: string, now = Date.now()): string {
  const ms = new Date(dueAt).getTime() - now;
  if (!Number.isFinite(ms)) return '';
  if (ms <= 0) return 'Time is up';
  const min = Math.floor(ms / 60_000);
  const h = Math.floor(min / 60);
  const d = Math.floor(h / 24);
  if (d >= 1) return `${d} day${d > 1 ? 's' : ''} ${h % 24} h left`;
  if (h >= 1) return `${h} h ${min % 60} min left`;
  return `${Math.max(min, 1)} min left`;
}

export const flagLabel = (flag?: string) => (flag === RESPONSE_MISSING_FLAG || !flag ? 'Customer response missing' : flag.replace(/_/g, ' '));
