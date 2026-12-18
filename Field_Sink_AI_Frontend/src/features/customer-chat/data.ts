/**
 * Customer data access (FSA-212, FSA-647). Every call goes through the typed client.
 * Contract gaps handled here (README §13):
 *  - The customer has no ticket → work order lookup. The work order id needed for sign-off is taken from the
 *    `signoff_requested` timeline event payload (wo_id). Proposal CC-004: add wo_id to Ticket or a customer job endpoint.
 *  - There is no ticket status stream for customers; the status screen polls the ticket and timeline.
 */
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { unwrap } from '../../api/unwrap';
import { normalizeStatus, stageOf } from '../../lib/status';
import { fromBackend } from '../shared/review';

type S = components['schemas'];
export type Ticket = S['Ticket'];
export type TicketEvent = S['TicketEvent'];

export async function loadMyTickets(): Promise<Ticket[]> {
  const out: Ticket[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const page = unwrap(await api.GET('/customer/tickets', { params: { query: { limit: 100, ...(cursor ? { cursor } : {}) } } }));
    out.push(...page.items);
    if (!page.next_cursor) break;
    cursor = page.next_cursor;
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export interface TicketView {
  ticket: Ticket;
  events: TicketEvent[];
}

export async function loadTicketView(id: string): Promise<TicketView> {
  const [ticket, timeline] = await Promise.all([
    api.GET('/tickets/{id}', { params: { path: { id } } }).then(unwrap),
    api.GET('/tickets/{id}/timeline', { params: { path: { id }, query: { limit: 100 } } }).then(unwrap),
  ]);
  return { ticket, events: timeline.items.map(fromBackend).sort((a, b) => a.at.localeCompare(b.at)) };
}

/** Customer-facing progress, derived only from the ticket status. */
export const CUSTOMER_STEPS = [
  { key: 'reported', title: 'Reported', hint: 'We have your request' },
  { key: 'diagnosed', title: 'Diagnosed', hint: 'Fault identified' },
  { key: 'assigned', title: 'Engineer assigned', hint: 'Visit planned' },
  { key: 'repair', title: 'Repair', hint: 'Engineer on site' },
  { key: 'verify', title: 'Review', hint: 'Rate and close' },
  { key: 'closed', title: 'Closed', hint: 'All done' },
];

export function customerStep(status: string): number {
  const s = normalizeStatus(status);
  if (['new', 'triaging'].includes(s)) return 0;
  if (['triaged', 'needs_review', 'awaiting_approval', 'approved', 'draft'].includes(s)) return 1;
  if (['offered', 'assigned', 'accepted', 'scheduled', 'open'].includes(s)) return 2;
  if (['in_progress', 'reopened'].includes(s)) return 3;
  if (stageOf(s) === 'review') return 4;
  if (stageOf(s) === 'done') return 6; // every step complete
  return 1; // escalated, on hold: still with the service team
}

/** Plain-language explanation of where the ticket is. Wording only; no rule is decided here. */
export function customerStatusText(status: string): string {
  const s = normalizeStatus(status);
  const map: Record<string, string> = {
    new: 'We have received your request and are looking at it now.',
    triaged: 'The fault has been diagnosed. We are preparing the visit.',
    awaiting_approval: 'The repair plan is with our service lead for approval.',
    approved: 'The repair is approved. An engineer is being assigned.',
    offered: 'We are confirming an engineer for your visit.',
    assigned: 'An engineer has been assigned to your job.',
    scheduled: 'Your visit is scheduled.',
    in_progress: 'The engineer is working on the repair.',
    reopened: 'The job was reopened and is being worked on again.',
    awaiting_review: 'The engineer has finished. Please review the work, rate it and close your ticket below.',
    in_review: 'The engineer has finished. Please review the work, rate it and close your ticket below.',
    escalated: 'Your ticket has been passed to a senior member of the service team.',
    completed: 'The repair is complete.',
    closed: 'This ticket is closed. Thank you.',
    cancelled: 'This ticket was cancelled.',
  };
  return map[s] ?? 'Your ticket is being handled by the service team.';
}

export const hasFeedback = (events: TicketEvent[]) => events.some((e) => e.type === 'feedback');
export const lastWorkOrderId = (events: TicketEvent[]) => {
  for (let i = events.length - 1; i >= 0; i--) {
    const w = (events[i].payload as Record<string, unknown> | undefined)?.wo_id;
    if (typeof w === 'string') return w;
  }
  return null;
};
