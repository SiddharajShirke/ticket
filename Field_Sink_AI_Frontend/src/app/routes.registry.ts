import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/** One line per screen. This is the only place a new screen or role is declared. */
export interface RouteEntry {
  /** Role allowed to open this screen. Roles are data: any string. */
  role: string;
  /** Absolute path, e.g. "/customer". */
  path: string;
  /** The screen component (lazy loaded). */
  screen: LazyExoticComponent<ComponentType> | ComponentType;
  /** Feature flag (key of runtime config flags) that must be on. Omit = always on. */
  flag?: string;
}

export const ROUTES: RouteEntry[] = [
  // Customer (Phase 2 of the M4 build)
  { role: 'customer', path: '/customer', screen: lazy(() => import('../features/customer-chat/CustomerHome')) },
  { role: 'customer', path: '/customer/equipment', screen: lazy(() => import('../features/customer-chat/MyEquipment')) },
  { role: 'customer', path: '/customer/tickets', screen: lazy(() => import('../features/customer-chat/MyTickets')) },
  { role: 'customer', path: '/customer/tickets/:id', screen: lazy(() => import('../features/customer-chat/TicketStatus')) },

  // Engineer (Phase 1 of the M4 build)
  { role: 'engineer', path: '/engineer', screen: lazy(() => import('../features/engineer/EngineerHome')) },
  { role: 'engineer', path: '/engineer/profile', screen: lazy(() => import('../features/engineer/profile/Profile')) },
  { role: 'engineer', path: '/engineer/tool-gateway', screen: lazy(() => import('../features/shared/tool-gateway/ToolGateway')) },
  { role: 'engineer', path: '/engineer/calendar', screen: lazy(() => import('../features/engineer/calendar/Calendar')) },
  { role: 'engineer', path: '/engineer/board', screen: lazy(() => import('../features/engineer/board/JobBoard')) },
  { role: 'engineer', path: '/engineer/jobs/:id', screen: lazy(() => import('../features/engineer/jobs/JobDetail')) },
  { role: 'engineer', path: '/engineer/jobs/:id/copilot', screen: lazy(() => import('../features/engineer/copilot/CopilotScreen')) },
  { role: 'engineer', path: '/engineer/jobs/:id/finish', screen: lazy(() => import('../features/engineer/finish/FinishWizard')) },

  // Service Lead, including every former Admin function (Phase 3 of the M4 build)
  { role: 'lead', path: '/lead', screen: lazy(() => import('../features/lead/LeadHome')) },
  { role: 'lead', path: '/lead/analytics', screen: lazy(() => import('../features/lead/analytics/Analytics')) },
  { role: 'lead', path: '/lead/board', screen: lazy(() => import('../features/lead/board/TicketBoard')) },
  { role: 'lead', path: '/lead/tickets/:id', screen: lazy(() => import('../features/lead/ticket360/Ticket360')) },
  { role: 'lead', path: '/lead/approvals', screen: lazy(() => import('../features/lead/approvals/ApprovalsQueue')) },
  { role: 'lead', path: '/lead/escalations', screen: lazy(() => import('../features/lead/escalations/Escalations')) },
  { role: 'lead', path: '/lead/tool-gateway', screen: lazy(() => import('../features/shared/tool-gateway/ToolGateway')) },
  { role: 'lead', path: '/lead/knowledge', screen: lazy(() => import('../features/lead/knowledge/KnowledgeAdmin')) },
  { role: 'lead', path: '/lead/learning', screen: lazy(() => import('../features/lead/knowledge/LearningPage')) },
  { role: 'lead', path: '/lead/team', screen: lazy(() => import('../features/lead/admin/TeamUsers')) },
  { role: 'lead', path: '/lead/contacts', screen: lazy(() => import('../features/lead/admin/CustomerContacts')) },
  { role: 'lead', path: '/lead/settings', screen: lazy(() => import('../features/lead/admin/Settings')) },
];
