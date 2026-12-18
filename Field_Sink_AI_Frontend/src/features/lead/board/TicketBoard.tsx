import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Avatar, Button, Empty, ErrorState, Icon, Loading, PageHeader, PriorityBadge, SearchInput, StatusPill, Table, Tabs, Toggle, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { formatDateTime, humanize, relativeTime } from '../../../lib/format';
import { priorityRank, stageOf, statusMeta } from '../../../lib/status';
import { listTickets, type Ticket } from '../shared/data';

async function loadBoard() {
  const [board, atRisk] = await Promise.all([api.GET('/lead/board').then(unwrap), listTickets({ sla_risk: true })]);
  // The board keeps the API's status order (C4 states.yml); lanes only group statuses for reading.
  const tickets = board.columns.flatMap((c) => c.tickets);
  return { tickets, statuses: board.columns.map((c) => c.status), risk: new Set(atRisk.map((t) => t.ticket_id)) };
}

type View = 'board' | 'list';

/** Ticket board (FSA-315 lead board). API: GET /lead/board, GET /tickets?sla_risk=true. Read-only: moves happen through the workflow, never by dragging. */
export default function TicketBoard() {
  const load = useCallback(() => loadBoard(), []);
  const data = useApi(load);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [view, setView] = useState<View>('board');
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('all');
  const [status, setStatus] = useState('all');
  const [engineer, setEngineer] = useState('all');
  const [column, setColumn] = useState('');
  const [riskOnly, setRiskOnly] = useState(params.get('sla') === '1');
  const [showCancelled, setShowCancelled] = useState(false);

  const all = useMemo(() => (data.status === 'ready' ? data.data.tickets : []), [data]);
  const risk = useMemo(() => (data.status === 'ready' ? data.data.risk : new Set<string>()), [data]);
  const priorities = useMemo(() => [...new Set(all.map((t) => t.priority))].sort((a, b) => priorityRank(a) - priorityRank(b)), [all]);
  const engineers = useMemo(() => [...new Set(all.map((t) => t.engineer_name).filter((n): n is string => !!n))].sort(), [all]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((t) => priority === 'all' || t.priority === priority)
      .filter((t) => status === 'all' || t.status === status)
      .filter((t) => engineer === 'all' || (t.engineer_name ?? '') === engineer)
      .filter((t) => !riskOnly || risk.has(t.ticket_id))
      .filter((t) => !q || [t.ticket_id, t.summary, t.customer_id, t.asset_id, t.engineer_name].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || b.created_at.localeCompare(a.created_at));
  }, [all, priority, status, engineer, riskOnly, risk, query]);

  if (data.status === 'loading') return <Loading label="Loading the board…" variant="cards" />;
  if (data.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load the board" detail={data.error} onRetry={data.reload} />
      </div>
    );

  // one column per ticket state, in the order the API gives them; a phone shows one of them at a time
  const lanes = data.data.statuses
    .filter((s) => showCancelled || stageOf(s) !== 'cancelled')
    .map((s) => ({ key: s, title: statusMeta(s).label, rows: filtered.filter((t) => t.status === s) }));
  const current = lanes.find((l) => l.key === column) ?? lanes.find((l) => l.rows.length > 0) ?? lanes[0];

  const columns: Column<Ticket>[] = [
    {
      key: 'summary',
      header: 'Ticket',
      render: (t) => (
        <div>
          <strong style={{ color: 'var(--ink)' }}>{t.summary ?? t.ticket_id}</strong>
          <div className="fs-muted fs-small">
            {t.ticket_id} · {t.customer_id} · <code>{t.asset_id}</code> · {t.engineer_name ?? 'No engineer yet'}
          </div>
        </div>
      ),
      sortValue: (t) => t.summary ?? '',
    },
    { key: 'status', header: 'Status', render: (t) => <StatusPill status={t.status} />, sortValue: (t) => t.status },
    { key: 'priority', header: 'Priority', render: (t) => <PriorityBadge priority={t.priority} />, sortValue: (t) => priorityRank(t.priority) },
    {
      key: 'sla',
      header: 'SLA',
      render: (t) => (risk.has(t.ticket_id) ? <span className="fs-badge fs-tone-warning">At risk</span> : <span className="fs-muted">—</span>),
      sortValue: (t) => (risk.has(t.ticket_id) ? 0 : 1),
    },
    { key: 'created', header: 'Reported', render: (t) => <span title={formatDateTime(t.created_at)}>{relativeTime(t.created_at)}</span>, sortValue: (t) => t.created_at },
  ];

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Operations"
        title="Ticket board"
        description="Every ticket by state. Status changes come from the workflow and the API, so cards cannot be dragged."
        actions={
          <Button variant="secondary" icon="refresh" onClick={data.reload}>
            Refresh
          </Button>
        }
      />

      <div className="fs-card">
        <div className="fs-filters">
          <Tabs
            label="View"
            value={view}
            onChange={setView}
            items={[
              { key: 'board', label: 'Board' },
              { key: 'list', label: 'List', count: filtered.length },
            ]}
          />
          <span style={{ flex: 1 }} />
          <Toggle label={`SLA at risk only (${risk.size})`} checked={riskOnly} onChange={setRiskOnly} />
          {view === 'board' ? (
            <Toggle label="Show cancelled" checked={showCancelled} onChange={setShowCancelled} />
          ) : null}
          <select className="fs-select" aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)} style={{ width: 150 }}>
            <option value="all">All priorities</option>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {humanize(p)}
              </option>
            ))}
          </select>
          <select className="fs-select" aria-label="Engineer" value={engineer} onChange={(e) => setEngineer(e.target.value)} style={{ width: 170 }}>
            <option value="all">All engineers</option>
            <option value="">No engineer</option>
            {engineers.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <select className="fs-select" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 170 }}>
            <option value="all">All statuses</option>
            {data.data.statuses.map((s) => (
              <option key={s} value={s}>
                {statusMeta(s).label}
              </option>
            ))}
          </select>
          <SearchInput value={query} onChange={setQuery} placeholder="Search tickets" label="Search tickets" />
        </div>

        {view === 'list' ? (
          <Table
            caption="Tickets"
            columns={columns}
            rows={filtered}
            rowKey={(t) => t.ticket_id}
            onRowClick={(t) => navigate(`/lead/tickets/${t.ticket_id}`)}
            empty={<Empty compact icon="ticket" message="No tickets match these filters." />}
          />
        ) : (
          <div style={{ padding: 14 }}>
            {current ? (
              <div className="fs-board-tabs">
                <Tabs label="Ticket state" value={current.key} onChange={setColumn} items={lanes.map((l) => ({ key: l.key, label: l.title, count: l.rows.length }))} />
              </div>
            ) : null}
            <div className="fs-board" role="list" aria-label="Ticket board">
              {lanes.map((l) => (
                <section key={l.key} className="fs-kanban-col" data-current={l.key === current?.key} role="listitem" aria-label={`${l.title}, ${l.rows.length} tickets`}>
                  <div className="fs-kanban-head">
                    <span className="fs-row" style={{ gap: 8 }}>
                      <span className="fs-dot" style={{ background: `var(--state-${l.key}-fg)`, marginTop: 0 }} />
                      {l.title}
                    </span>
                    <span className="fs-tab-count">{l.rows.length}</span>
                  </div>
                  {l.rows.length === 0 ? (
                    <p className="fs-muted fs-small" style={{ textAlign: 'center', padding: '24px 8px' }}>
                      No tickets
                    </p>
                  ) : (
                    l.rows.map((t) => (
                      <Link key={t.ticket_id} to={`/lead/tickets/${t.ticket_id}`} className="fs-kanban-card">
                        <div className="fs-row-between">
                          <span className="fs-mono fs-muted fs-small">{t.ticket_id}</span>
                          <PriorityBadge priority={t.priority} />
                        </div>
                        <strong style={{ lineHeight: 1.35, color: 'var(--ink)', fontSize: 13.5 }}>{t.summary ?? 'No summary'}</strong>
                        <span className="fs-row fs-small" style={{ gap: 8 }}>
                          {t.engineer_name ? <Avatar name={t.engineer_name} size={24} /> : null}
                          {t.engineer_name ?? <span className="fs-muted">No engineer yet</span>}
                        </span>
                        <div className="fs-row-between">
                          <StatusPill status={t.status} />
                          <span className="fs-small fs-muted">{relativeTime(t.created_at)}</span>
                        </div>
                        {stageOf(t.status) === 'review' ? (
                          <span className="fs-badge fs-tone-warning" style={{ alignSelf: 'flex-start' }}>
                            <Icon name="star" size={12} /> Waiting for customer review
                          </span>
                        ) : null}
                        {risk.has(t.ticket_id) ? (
                          <span className="fs-badge fs-tone-warning" style={{ alignSelf: 'flex-start' }}>
                            <Icon name="clock" size={12} /> SLA at risk
                          </span>
                        ) : null}
                      </Link>
                    ))
                  )}
                </section>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
