import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, matchPath } from 'react-router-dom';
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import type { SseMessage } from '../../api/sse';
import { useToast, ThemeButton, Avatar, Drawer, Icon, IconButton, Loading } from '../../components';
import { useOutbox } from '../../hooks/useOutbox';
import { useSSE } from '../../hooks/useSSE';
import { NOTIFICATION_EVENT, NOTIFICATION_POLL_MS } from '../../lib/notifications';
import { relativeTime } from '../../lib/format';
import { requestPersistentStorage } from '../../lib/offline/storage';
import { startSyncEngine } from '../../lib/offline/outbox';
import { NAV, NOTICE_LINK, OFFLINE_ROLES, ROLE_LABEL, type NavEntry } from '../nav.registry';
import { useRuntimeConfig } from '../providers/runtimeConfig';
import { useSession } from '../providers/session';
import { enabledRoutes, navFor } from '../registry';
import { ROUTES } from '../routes.registry';

type Notification = components['schemas']['Notification'];

function groupNav(items: NavEntry[]) {
  const groups: { name: string; items: NavEntry[] }[] = [];
  for (const n of items) {
    const name = n.group ?? '';
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, items: [] }));
    g.items.push(n);
  }
  return groups;
}

/** Home paths (/engineer, /lead, /customer) only light up on an exact match. */
const isRoleHome = (path: string) => path.split('/').filter(Boolean).length === 1;

function NavItems({ items, onNavigate }: { items: NavEntry[]; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="fs-nav">
      {groupNav(items).map((g) => (
        <div key={g.name} className="fs-nav-group">
          {g.name ? <div className="fs-nav-group-label">{g.name}</div> : null}
          {g.items.map((n) => (
            <NavLink key={n.path} to={n.path} end={isRoleHome(n.path)} onClick={onNavigate} className={({ isActive }) => (isActive ? 'active' : undefined)}>
              <Icon name={n.icon ?? 'chevronRight'} size={18} />
              {n.label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const box = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const navigate = useNavigate();
  const { role: viewer } = useSession();

  /** Where a notice leads: the ticket (or job) it is about, by the viewer's role. */
  function target(n: Notification): string | null {
    const p = (n.payload ?? {}) as { ticket_id?: string; wo_id?: string };
    const link = viewer ? NOTICE_LINK[viewer] : undefined;
    return p.ticket_id && link ? link({ ticket_id: p.ticket_id, wo_id: p.wo_id }) : null;
  }

  // In-app notifications (D-036): pushed over SSE (GET /notifications/stream); if the stream is unavailable the bell
  // falls back to polling GET /notifications. Each new notification is also re-broadcast in the page as a
  // "fs:notification" DOM event so open screens (for example the customer ticket page) can refresh at once.
  const known = useRef<Set<string> | null>(null); // null until the first load, so old items are not re-broadcast
  const merge = useCallback((incoming: Notification[]) => {
    const first = known.current === null;
    const ids = (known.current ??= new Set());
    const fresh = incoming.filter((n) => n?.notification_id && !ids.has(n.notification_id));
    if (!fresh.length) return;
    fresh.forEach((n) => ids.add(n.notification_id));
    if (!first)
      fresh.forEach((n) => {
        window.dispatchEvent(new CustomEvent<Notification>(NOTIFICATION_EVENT, { detail: n }));
        toast.info(n.text);
      });
    setItems((xs) => [...fresh.filter((n) => !xs.some((x) => x.notification_id === n.notification_id)), ...xs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 30));
  }, [toast]);

  const poll = useCallback(() => {
    api.GET('/notifications', { params: { query: { limit: 20 } } }).then(
      (r) => r.data && merge(r.data.items),
      () => undefined,
    );
  }, [merge]);

  useEffect(poll, [poll]);

  const onEvent = useCallback(
    (m: SseMessage) => {
      if (m.event !== 'notification') return;
      const n = m.data as unknown as Notification;
      if (n?.notification_id) merge([n]);
    },
    [merge],
  );
  const sse = useSSE('/notifications/stream', onEvent, { minGapMs: 15_000 });

  // Polling fallback while the stream is not open (closed by the server, blocked by a proxy, or reconnecting).
  useEffect(() => {
    if (sse === 'open' || sse === 'connecting') return;
    const t = setInterval(() => document.visibilityState === 'visible' && poll(), NOTIFICATION_POLL_MS);
    return () => clearInterval(t);
  }, [sse, poll]);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const unread = items.filter((n) => !n.read && !seen.has(n.notification_id)).length;
  return (
    <div className="fs-bell" ref={box} style={{ position: 'relative' }}>
      <IconButton
        icon="bell"
        label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        onClick={() => {
          setOpen((o) => !o);
          setSeen(new Set(items.map((n) => n.notification_id)));
        }}
      />
      {unread ? <span className="fs-bell-dot" aria-hidden="true" /> : null}
      {open ? (
        <div className="fs-popover" role="dialog" aria-label="Notifications">
          <div className="fs-popover-head">
            <strong className="fs-h3">Notifications</strong>
            <span className="fs-muted fs-tiny">Live</span>
          </div>
          {items.length === 0 ? (
            <p className="fs-muted fs-small" style={{ padding: 16, margin: 0 }}>
              You are all caught up.
            </p>
          ) : (
            items.map((n) => (
              <div
                key={n.notification_id}
                className="fs-popover-item"
                role={target(n) ? 'link' : undefined}
                tabIndex={target(n) ? 0 : undefined}
                style={target(n) ? { cursor: 'pointer' } : undefined}
                onClick={() => {
                  const to = target(n);
                  if (to) {
                    setOpen(false);
                    navigate(to);
                  }
                }}
                onKeyDown={(e) => {
                  const to = target(n);
                  if (to && e.key === 'Enter') {
                    setOpen(false);
                    navigate(to);
                  }
                }}
              >
                <span className="fs-dot" style={{ background: n.read ? 'var(--line-2)' : 'var(--brand)', marginTop: 6, flex: '0 0 8px' }} />
                <div>
                  <div>{n.text}</div>
                  <div className="fs-muted fs-tiny">{relativeTime(n.created_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Role shell: dark sidebar (desktop), sticky top bar, bottom navigation and menu drawer (phone). */
export function Shell() {
  const { role, user, logout } = useSession();
  const { flags } = useRuntimeConfig();
  const outbox = useOutbox();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const items = useMemo(() => (role ? navFor(NAV, enabledRoutes(ROUTES, flags), role) : []), [role, flags]);
  const pending = outbox.filter((i) => i.state === 'pending').length;

  // Replay runs when the offline_sync flag is on, or when items are already queued (so nothing queued is ever stranded).
  const syncOn = !!role && OFFLINE_ROLES.has(role) && (flags.offline_sync === true || outbox.length > 0);
  useEffect(() => {
    if (!syncOn) return;
    startSyncEngine();
    void requestPersistentStorage();
  }, [syncOn]);

  const current = [...items].sort((a, b) => b.path.length - a.path.length).find((n) => matchPath({ path: n.path, end: false }, location.pathname));
  const name = user?.name ?? ROLE_LABEL[role ?? ''] ?? role ?? '';

  return (
    <div className="fs-shell">
      <aside className="fs-sidebar" aria-label="Sidebar">
        <div className="fs-brand">
          <span className="fs-brand-mark">
            <Icon name="logo" size={20} strokeWidth={2.2} />
          </span>
          <div>
            <div className="fs-brand-name">
              FieldServe <span>AI</span>
            </div>
            <div className="fs-brand-sub">Field service &amp; work orders</div>
          </div>
        </div>
        <NavItems items={items} />
        <div className="fs-sidebar-foot">
          <div className="fs-user">
            <Avatar name={name} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="fs-user-name">{name}</div>
              <div className="fs-user-role">{ROLE_LABEL[role ?? ''] ?? role}</div>
            </div>
            <button type="button" className="fs-btn fs-btn-ghost fs-btn-icon fs-btn-sm" style={{ color: 'var(--panel-muted)' }} aria-label="Log out" title="Log out" onClick={() => void logout()}>
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="fs-main-col">
        <header className="fs-topbar">
          <IconButton icon="menu" label="Open menu" className="fs-mobile-only" onClick={() => setMenu(true)} />
          <div className="fs-topbar-title">
            <span className="fs-muted fs-crumb-role">{ROLE_LABEL[role ?? ''] ?? role}</span>
            {current ? (
              <>
                <Icon name="chevronRight" size={14} className="fs-muted fs-crumb-role" />
                <span>{current.label}</span>
              </>
            ) : null}
          </div>
          <span className="sr-only">Role: {role}</span>
          <div className="fs-topbar-spacer" />
          {role && OFFLINE_ROLES.has(role) && pending ? (
            <span className="fs-badge fs-tone-warning" title="Changes waiting to sync">
              <Icon name="sync" size={13} /> {pending} to sync
            </span>
          ) : null}
          <ThemeButton />
          <Notifications />
        </header>
        <main className="fs-content">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {items.length ? (
        <nav aria-label="Bottom" className="fs-bottom-nav">
          {items
            .filter((n) => n.primary)
            .slice(0, 4)
            .map((n) => (
              <NavLink key={n.path} to={n.path} end={isRoleHome(n.path)} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                <Icon name={n.icon ?? 'chevronRight'} size={20} />
                {n.label}
              </NavLink>
            ))}
        </nav>
      ) : null}

      <Drawer open={menu} onClose={() => setMenu(false)} title="FieldServe AI" subtitle={`${name} · ${ROLE_LABEL[role ?? ''] ?? role}`} width={320}>
        <div style={{ background: 'var(--navy-900)', borderRadius: 14, margin: '-4px -6px' }}>
          <NavItems items={items} onNavigate={() => setMenu(false)} />
        </div>
        <button type="button" className="fs-btn fs-btn-secondary" onClick={() => void logout()}>
          <Icon name="logout" size={16} /> Log out
        </button>
      </Drawer>
    </div>
  );
}
