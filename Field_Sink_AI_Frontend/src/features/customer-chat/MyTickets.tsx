import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorState, Icon, Loading, PageHeader, SearchInput, StatusPill, Tabs } from '../../components';
import { useApi } from '../../hooks/useApi';
import { formatDate, relativeTime } from '../../lib/format';
import { isAwaitingSignoff, isDone } from '../../lib/status';
import { CUSTOMER_STEPS, customerStatusText, customerStep, loadMyTickets, type Ticket } from './data';

type Tab = 'open' | 'closed';

/** My tickets (FSA-212 ticket status list). API: GET /customer/tickets (only the signed-in customer's tickets). */
export default function MyTickets() {
  const load = useCallback(() => loadMyTickets(), []);
  const tickets = useApi(load);
  const [tab, setTab] = useState<Tab>('open');
  const [query, setQuery] = useState('');

  const all = useMemo(() => (tickets.status === 'ready' ? tickets.data : []), [tickets]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((t) => (tab === 'open' ? !isDone(t.status) : isDone(t.status)))
      .filter((t) => !q || [t.ticket_id, t.summary].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => Number(isAwaitingSignoff(b.status)) - Number(isAwaitingSignoff(a.status)) || b.created_at.localeCompare(a.created_at));
  }, [all, tab, query]);

  if (tickets.status === 'loading') return <Loading label="Loading your tickets…" variant="cards" />;
  if (tickets.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load your tickets" detail={tickets.error} onRetry={tickets.reload} />
      </div>
    );

  const openCount = all.filter((t) => !isDone(t.status)).length;
  const needsYou = all.filter((t) => isAwaitingSignoff(t.status));

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Support"
        title="My tickets"
        description="Follow every request from the first report to the signed-off repair."
        actions={
          <Link to="/customer" className="fs-btn fs-btn-primary">
            <Icon name="plus" size={16} /> Report a fault
          </Link>
        }
      />

      {needsYou.length ? (
        <div className="fs-action-banner" role="status">
          <span className="fs-card-title-icon" style={{ background: 'var(--amber-50)', color: 'var(--amber)' }}>
            <Icon name="star" size={18} />
          </span>
          <div style={{ flex: 1, minWidth: 220 }}>
            <strong>{needsYou.length === 1 ? 'A repair is waiting for your review' : `${needsYou.length} repairs are waiting for your review`}</strong>
            <p className="fs-muted fs-small" style={{ margin: '2px 0 0' }}>
              Review the work, give a rating and close your ticket. If it is not fixed, tap “Fix didn’t work”. With no response in 48 hours the ticket closes automatically.
            </p>
          </div>
          <Link to={`/customer/tickets/${needsYou[0].ticket_id}`} className="fs-btn fs-btn-primary fs-btn-sm">
            Review and close <Icon name="arrowRight" size={14} />
          </Link>
        </div>
      ) : null}

      <div className="fs-card">
        <div className="fs-row-between fs-wrap" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
          <Tabs
            label="Ticket filter"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'open', label: 'Open', count: openCount },
              { key: 'closed', label: 'Closed', count: all.length - openCount },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search tickets" label="Search tickets" />
        </div>
        {rows.length === 0 ? (
          <Empty
            icon="ticket"
            title={query ? 'No matching tickets' : tab === 'open' ? 'No open tickets' : 'No closed tickets yet'}
            message={query ? 'Try a different word or ticket number.' : tab === 'open' ? 'When you report a fault in the support chat, it appears here.' : 'Finished and cancelled tickets appear here.'}
            action={
              tab === 'open' && !query ? (
                <Link to="/customer" className="fs-btn fs-btn-secondary fs-btn-sm">
                  <Icon name="chat" size={15} /> Open the support chat
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div>
            {rows.map((t) => (
              <TicketRow key={t.ticket_id} t={t} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TicketRow({ t }: { t: Ticket }) {
  const step = customerStep(t.status);
  return (
    <Link to={`/customer/tickets/${t.ticket_id}`} className="fs-ticket-row" aria-label={`${t.summary ?? t.ticket_id}, ${t.ticket_id}`}>
      <div style={{ minWidth: 0 }}>
        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
          <strong style={{ fontSize: 15, color: 'var(--ink)' }}>{t.summary ?? 'Service request'}</strong>
          <StatusPill status={t.status} />
        </div>
        <p className="fs-muted fs-small" style={{ margin: '4px 0 0' }}>
          {t.ticket_id} · Reported {formatDate(t.created_at)} ({relativeTime(t.created_at)}) · {customerStatusText(t.status)}
        </p>
        <div className="fs-progress" aria-hidden="true">
          {CUSTOMER_STEPS.map((s, i) => (
            <span key={s.key} data-on={i < step || (i === step && step < CUSTOMER_STEPS.length) ? 'true' : 'false'} />
          ))}
        </div>
      </div>
      <span className="fs-row" style={{ gap: 8 }}>
        {isAwaitingSignoff(t.status) ? <span className="fs-badge fs-tone-warning">Action needed</span> : null}
        <Icon name="chevronRight" size={18} />
      </span>
    </Link>
  );
}
