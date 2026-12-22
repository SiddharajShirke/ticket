/**
 * Side navigation (desktop) and bottom navigation (phone). A route without an entry here is simply not in the nav.
 * Three roles only: customer, engineer, lead. Former Admin functions live under the lead's
 * "Administration" group (product decision, see README_M4_PRIYANSHU.md §5).
 */
export interface NavEntry {
  role: string;
  path: string;
  label: string;
  icon?: string;
  group?: string;
  /** Shown in the phone bottom bar (max 4 per role); the rest is in the menu drawer. */
  primary?: boolean;
}

export const NAV: NavEntry[] = [
  // Customer
  { role: 'customer', path: '/customer', label: 'Support chat', icon: 'chat', group: 'Support', primary: true },
  { role: 'customer', path: '/customer/tickets', label: 'My tickets', icon: 'ticket', group: 'Support', primary: true },
  { role: 'customer', path: '/customer/equipment', label: 'My equipment', icon: 'box', group: 'Support', primary: true },

  // Engineer
  { role: 'engineer', path: '/engineer', label: 'My jobs', icon: 'jobs', group: 'Work', primary: true },
  { role: 'engineer', path: '/engineer/calendar', label: 'My calendar', icon: 'calendar', group: 'Work', primary: true },
  { role: 'engineer', path: '/engineer/board', label: 'Job board', icon: 'board', group: 'Work', primary: true },
  { role: 'engineer', path: '/engineer/tool-gateway', label: 'Tool Gateway', icon: 'settings', group: 'Work' },
  { role: 'engineer', path: '/engineer/profile', label: 'My profile', icon: 'users', group: 'Work', primary: true },

  // Service Lead: operations
  { role: 'lead', path: '/lead', label: 'Overview', icon: 'home', group: 'Operations', primary: true },
  { role: 'lead', path: '/lead/board', label: 'Ticket board', icon: 'board', group: 'Operations', primary: true },
  { role: 'lead', path: '/lead/approvals', label: 'Approvals', icon: 'approve', group: 'Operations', primary: true },
  { role: 'lead', path: '/lead/escalations', label: 'Escalations & audit', icon: 'flag', group: 'Operations', primary: true },
  { role: 'lead', path: '/lead/tool-gateway', label: 'Tool Gateway', icon: 'settings', group: 'Operations' },
  { role: 'lead', path: '/lead/analytics', label: 'Analytics', icon: 'chart', group: 'Operations' },
  { role: 'lead', path: '/lead/knowledge', label: 'Knowledge', icon: 'book', group: 'Knowledge' },
  { role: 'lead', path: '/lead/learning', label: 'Learning', icon: 'chart', group: 'Knowledge' },
  // Service Lead: former Admin functions (no separate Admin role, route or login)
  { role: 'lead', path: '/lead/team', label: 'Team & users', icon: 'users', group: 'Administration' },
  { role: 'lead', path: '/lead/contacts', label: 'Customer contacts', icon: 'contact', group: 'Administration' },
  { role: 'lead', path: '/lead/settings', label: 'Settings', icon: 'settings', group: 'Administration' },
];

/** Where a tapped notification leads, by role: the ticket or job it is about. */
export const NOTICE_LINK: Record<string, (about: { ticket_id: string; wo_id?: string }) => string> = {
  customer: (a) => `/customer/tickets/${a.ticket_id}`,
  engineer: (a) => (a.wo_id ? `/engineer/jobs/${a.wo_id}` : '/engineer'),
  lead: (a) => `/lead/tickets/${a.ticket_id}`,
};

export const ROLE_LABEL: Record<string, string> = { customer: 'Customer', engineer: 'Field engineer', lead: 'Service lead' };

/** Roles that work in the field: the shell starts the offline outbox sync and shows the "to sync" badge (FSA-660/661). */
export const OFFLINE_ROLES: ReadonlySet<string> = new Set(['engineer']);
