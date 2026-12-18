/** What the customer sees: five plain steps. Several internal states map onto one step. */
export const STEPS = ['Received', 'Being reviewed', 'Engineer assigned', 'Work in progress', 'Completed'] as const;

const STEP_OF: Record<string, number> = {
  new: 0,
  triaged: 1,
  awaiting_approval: 1,
  approved: 1,
  escalated: 1,
  offered: 2,
  assigned: 2,
  scheduled: 2,
  in_progress: 3,
  awaiting_review: 3,
  closed: 4,
};

/** Index of the current step, or null when the ticket was cancelled. Unknown states count as "Being reviewed". */
export function stepOf(status: string): number | null {
  if (status === 'cancelled') return null;
  return STEP_OF[status] ?? 1;
}

/** One friendly sentence for the current state. */
export function statusSentence(status: string): string {
  switch (status) {
    case 'new':
      return 'We have your request and are looking at it.';
    case 'awaiting_approval':
      return 'Waiting for a manager to approve the visit.';
    case 'escalated':
      return 'A service lead is looking at this personally.';
    case 'offered':
    case 'assigned':
      return 'An engineer is being lined up for your visit.';
    case 'scheduled':
      return 'Your visit is scheduled.';
    case 'in_progress':
      return 'The engineer is working on it.';
    case 'awaiting_review':
      return 'The work is done. The engineer will ask you for a sign-off code.';
    case 'closed':
      return 'All done. The job is closed.';
    case 'cancelled':
      return 'This request was cancelled.';
    default:
      return 'We are working on it.';
  }
}
