/**
 * Display metadata for ticket and work-order statuses.
 *
 * The status VALUE always comes from the API (C4 states file). This table only decides how a value LOOKS.
 * It covers both vocabularies found in the project documents, because they do not agree yet:
 *  - contracts/states.yml (C4 v1.0.0, status DRAFT-M1): new, triaged, awaiting_approval, approved, offered,
 *    assigned, scheduled, in_progress, awaiting_review, closed, escalated, cancelled
 *  - Planning v1.2 §4.3 / §8.2 (and the brief's "v3.0" list): NEW, TRIAGING, NEEDS_REVIEW, AWAITING_APPROVAL,
 *    ASSIGNED, ACCEPTED, IN_PROGRESS, IN_REVIEW, REOPENED, COMPLETED, CLOSED, CANCELLED, DUPLICATE
 *  - WO status (planning §8.2): DRAFT, OPEN, IN_PROGRESS, COMPLETED, CLOSED, CANCELLED, REJECTED
 * Unknown values are shown humanised in a neutral tone. Nothing here moves a ticket between states.
 */
import type { Tone } from '../components/Badge';
import { humanize } from './format';

export type Stage = 'intake' | 'todo' | 'active' | 'review' | 'done' | 'blocked' | 'cancelled';

interface Meta {
  label: string;
  tone: Tone;
  stage: Stage;
}

const META: Record<string, Meta> = {
  new: { label: 'New', tone: 'info', stage: 'intake' },
  triaging: { label: 'Triaging', tone: 'info', stage: 'intake' },
  triaged: { label: 'Triaged', tone: 'info', stage: 'intake' },
  needs_review: { label: 'Needs review', tone: 'warning', stage: 'blocked' },
  awaiting_approval: { label: 'Awaiting approval', tone: 'violet', stage: 'blocked' },
  approved: { label: 'Approved', tone: 'brand', stage: 'intake' },
  draft: { label: 'Draft', tone: 'violet', stage: 'blocked' },
  offered: { label: 'Offered', tone: 'info', stage: 'todo' },
  assigned: { label: 'Assigned', tone: 'brand', stage: 'todo' },
  accepted: { label: 'Accepted', tone: 'brand', stage: 'todo' },
  scheduled: { label: 'Scheduled', tone: 'brand', stage: 'todo' },
  open: { label: 'Open', tone: 'brand', stage: 'todo' },
  in_progress: { label: 'In progress', tone: 'success', stage: 'active' },
  in_review: { label: 'Awaiting review', tone: 'warning', stage: 'review' },
  awaiting_review: { label: 'Awaiting review', tone: 'warning', stage: 'review' },
  reopened: { label: 'Reopened', tone: 'danger', stage: 'active' },
  on_hold: { label: 'On hold', tone: 'neutral', stage: 'blocked' },
  escalated: { label: 'Escalated', tone: 'danger', stage: 'blocked' },
  completed: { label: 'Completed', tone: 'success', stage: 'done' },
  closed: { label: 'Closed', tone: 'neutral', stage: 'done' },
  cancelled: { label: 'Cancelled', tone: 'neutral', stage: 'cancelled' },
  rejected: { label: 'Rejected', tone: 'danger', stage: 'cancelled' },
  duplicate: { label: 'Duplicate', tone: 'neutral', stage: 'cancelled' },
  pending: { label: 'Pending', tone: 'warning', stage: 'blocked' },
};

export const normalizeStatus = (s: string | null | undefined) => (s ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');

export function statusMeta(s: string | null | undefined): Meta {
  return META[normalizeStatus(s)] ?? { label: humanize(s) || 'Unknown', tone: 'neutral', stage: 'intake' };
}

export const stageOf = (s: string | null | undefined): Stage => statusMeta(s).stage;

/**
 * Display-only hints for which engineer buttons to SHOW. The backend still validates every transition
 * (C4 transition engine, 409 on a wrong state); a hidden button is a convenience, not a rule.
 */
export const canShowStartVisit = (s: string | null | undefined) => ['assigned', 'accepted', 'scheduled', 'open'].includes(normalizeStatus(s));
export const canShowFinish = (s: string | null | undefined) => ['in_progress', 'reopened'].includes(normalizeStatus(s));
export const isAwaitingSignoff = (s: string | null | undefined) => stageOf(s) === 'review';
export const isDone = (s: string | null | undefined) => ['done', 'cancelled'].includes(stageOf(s));

/** Priority order for sorting; values themselves come from the API (priority policy in config). */
export function priorityRank(p: string | null | undefined): number {
  return { critical: 0, high: 1, medium: 2, low: 3 }[normalizeStatus(p)] ?? 4;
}
