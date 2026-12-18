/**
 * Human labels for ticket timeline events (GET /tickets/{id}/timeline, C1 TicketEvent).
 * Event types are free strings in C1; known ones get a friendly label, unknown ones are humanised.
 */
import { humanize } from '../../lib/format';
import { statusMeta } from '../../lib/status';

const LABELS: Record<string, string> = {
  created: 'Ticket created',
  'photo.added': 'Photo added',
  'offer.sent': 'Offered to an engineer',
  'offer.rejected': 'Offer declined',
  'offer.expired': 'Offer expired',
  triaged: 'Triaged by AI',
  work_order_created: 'Work order raised',
  approval_requested: 'Sent for lead approval',
  approval_approved: 'Approved by service lead',
  approval_rejected: 'Rejected by service lead',
  engineer_assigned: 'Engineer assigned',
  visit_started: 'Visit started',
  visit_log_confirmed: 'Visit log confirmed',
  signoff_requested: 'Job finished: customer asked to review and close',
  customer_closed: 'Customer reviewed and closed the ticket',
  auto_closed: 'Closed automatically: customer response missing',
  signed_off: 'Customer closed the job',
  fix_failed: 'Fix did not work',
  customer_not_satisfied: "Customer: fix didn't work",
  feedback: 'Customer feedback',
  escalated: 'Escalated',
};

export function eventLabel(type: string, payload?: Record<string, unknown> | null): string {
  if (type === 'status_changed' && payload && typeof payload.status === 'string') return `Status: ${statusMeta(payload.status).label}`;
  return LABELS[type] ?? humanize(type);
}

export const eventIcon = (type: string) =>
  ({ created: 'ticket', triaged: 'spark', work_order_created: 'file', engineer_assigned: 'user', visit_started: 'play', visit_log_confirmed: 'edit', signoff_requested: 'bell', customer_closed: 'checkCircle', auto_closed: 'clock', signed_off: 'checkCircle', fix_failed: 'alert', customer_not_satisfied: 'thumbDown', feedback: 'star', approval_requested: 'approve' })[type] ?? 'check';
