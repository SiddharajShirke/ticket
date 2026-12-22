import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, ConfirmDialog, Empty, ErrorState, Icon, Loading, Notice, PageHeader, SearchInput, Table, Tabs, useToast, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, formatDateTime, humanize, relativeTime } from '../../../lib/format';
import { Reassignments } from './Reassignments';
import { listAudit, listExceptions, reasonTone, splitReason, ticketsById, type AuditEntry, type ExceptionItem, type Ticket } from '../shared/data';

type Tab = 'exceptions' | 'reassignments' | 'audit';

async function loadAll() {
  const [exceptions, audit] = await Promise.all([listExceptions(), listAudit()]);
  const tickets = await ticketsById(exceptions.map((e) => e.ticket_id));
  return { exceptions, audit, tickets };
}

const actorLabel = (a: string) => (a.startsWith('agent:') ? `AI · ${humanize(a.slice(6))}` : a);
const show = (v: unknown) => (v == null ? '—' : JSON.stringify(v, null, 1).replace(/[{}"]/g, '').trim() || '—');

/**
 * Escalations and audit (FSA-317 exceptions, FSA-318 audit + undo).
 * API: GET /lead/exceptions, GET /audit, POST /audit/{id}/undo (409 when it can no longer be undone).
 * Undo always goes to the backend; nothing is reverted in the browser.
 */
export default function Escalations() {
  const load = useCallback(() => loadAll(), []);
  const data = useApi(load);
  const toast = useToast();
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(params.get('tab') === 'audit' ? 'audit' : params.get('tab') === 'reassignments' ? 'reassignments' : 'exceptions');
  const [query, setQuery] = useState('');
  const [who, setWho] = useState<'all' | 'ai' | 'people'>('all');
  const [undoing, setUndoing] = useState<AuditEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exceptions = useMemo(() => (data.status === 'ready' ? data.data.exceptions : []), [data]);
  const audit = useMemo(() => (data.status === 'ready' ? data.data.audit : []), [data]);
  const tickets = useMemo(() => (data.status === 'ready' ? data.data.tickets : new Map<string, Ticket | null>()), [data]);
  const q = query.trim().toLowerCase();
  const exRows = exceptions.filter((e) => !q || [e.ticket_id, e.reason, tickets.get(e.ticket_id)?.summary].some((v) => v?.toLowerCase().includes(q)));
  const auditRows = audit
    .filter((a) => who === 'all' || (who === 'ai' ? a.actor.startsWith('agent:') : !a.actor.startsWith('agent:')))
    .filter((a) => !q || [a.action, a.actor, JSON.stringify(a.after ?? {})].some((v) => v.toLowerCase().includes(q)));

  async function undo() {
    if (!undoing) return;
    setBusy(true);
    setError(null);
    try {
      unwrap(await api.POST('/audit/{id}/undo', { params: { path: { id: undoing.audit_id } } }));
      toast.success('Change undone', `${humanize(undoing.action.replace(/[.:]/g, ' '))} was reverted by the server and logged.`);
      setUndoing(null);
      data.reload();
    } catch (e) {
      setError(errorMessage(e, 'The change could not be undone.'));
      setUndoing(null);
      data.reload();
    } finally {
      setBusy(false);
    }
  }

  if (data.status === 'loading') return <Loading label="Loading escalations…" />;
  if (data.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load escalations" detail={data.error} onRetry={data.reload} />
      </div>
    );

  const exColumns: Column<ExceptionItem>[] = [
    {
      key: 'reason',
      header: 'Reason',
      render: (e) => {
        const r = splitReason(e.reason);
        return (
          <div style={{ maxWidth: 560 }}>
            <Badge tone={reasonTone(r.label)}>{r.label}</Badge>
            <div style={{ marginTop: 4 }}>{r.detail}</div>
          </div>
        );
      },
      sortValue: (e) => e.reason,
    },
    {
      key: 'ticket',
      header: 'Ticket',
      render: (e) => (
        <div>
          <Link className="fs-link" to={`/lead/tickets/${e.ticket_id}`} onClick={(ev) => ev.stopPropagation()}>
            {e.ticket_id}
          </Link>
          <div className="fs-muted fs-small">{tickets.get(e.ticket_id)?.summary ?? ''}</div>
        </div>
      ),
      sortValue: (e) => e.ticket_id,
    },
    { key: 'at', header: 'Raised', render: (e) => <span title={e.at ? formatDateTime(e.at) : ''}>{relativeTime(e.at)}</span>, sortValue: (e) => e.at ?? '' },
    {
      key: 'open',
      header: '',
      align: 'right',
      render: (e) => (
        <Link to={`/lead/tickets/${e.ticket_id}`} className="fs-btn fs-btn-secondary fs-btn-sm">
          Open ticket
        </Link>
      ),
    },
  ];

  const auditColumns: Column<AuditEntry>[] = [
    { key: 'at', header: 'When', render: (a) => <span title={formatDateTime(a.at)}>{relativeTime(a.at)}</span>, sortValue: (a) => a.at, width: 110 },
    {
      key: 'actor',
      header: 'Who',
      render: (a) => (
        <span className="fs-row" style={{ gap: 6 }}>
          <span className={`fs-dot ${a.actor.startsWith('agent:') ? 'fs-dot-ai' : ''}`} style={{ marginTop: 0 }} />
          {actorLabel(a.actor)}
        </span>
      ),
      sortValue: (a) => a.actor,
    },
    { key: 'action', header: 'Action', render: (a) => <code>{a.action}</code>, sortValue: (a) => a.action },
    {
      key: 'change',
      header: 'Change',
      render: (a) => (
        <div className="fs-diff" aria-label="Before and after">
          <pre aria-label="Before">{show(a.before)}</pre>
          <pre aria-label="After">{show(a.after)}</pre>
        </div>
      ),
      width: '34%',
    },
    {
      key: 'undo',
      header: '',
      align: 'right',
      render: (a) =>
        a.undoable ? (
          <Button size="sm" variant="secondary" icon="undo" onClick={() => setUndoing(a)}>
            Undo
          </Button>
        ) : (
          <span className="fs-muted fs-small">{a.action.startsWith('undo:') ? 'Undo entry' : 'Not undoable'}</span>
        ),
    },
  ];

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Operations"
        title="Escalations & audit"
        description="Cases the AI could not finish safely, and every change it or a person made, with undo where the server allows it."
        actions={
          <Button variant="secondary" icon="refresh" onClick={data.reload}>
            Refresh
          </Button>
        }
      />

      {error ? (
        <Notice tone="danger" title="Undo did not go through">
          {error}
        </Notice>
      ) : null}

      <div className="fs-card">
        <div className="fs-filters">
          <Tabs
            label="Section"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'exceptions', label: 'Exceptions', count: exceptions.length },
              { key: 'reassignments', label: 'Reassignments' },
              { key: 'audit', label: 'Audit log', count: audit.length },
            ]}
          />
          <span style={{ flex: 1 }} />
          {tab === 'audit' ? (
            <select className="fs-select" aria-label="Who" value={who} onChange={(e) => setWho(e.target.value as typeof who)} style={{ width: 150 }}>
              <option value="all">Everyone</option>
              <option value="ai">AI agents</option>
              <option value="people">People</option>
            </select>
          ) : null}
          <SearchInput value={query} onChange={setQuery} placeholder={tab === 'audit' ? 'Search actions' : 'Search exceptions'} label="Search" />
        </div>
        {tab === 'reassignments' ? (
          <Reassignments />
        ) : tab === 'exceptions' ? (
          <Table
            caption="Exceptions"
            columns={exColumns}
            rows={exRows}
            rowKey={(e) => e.exception_id}
            empty={<Empty compact icon="checkCircle" title="No exceptions" message="Nothing needs a person right now." />}
          />
        ) : (
          <Table caption="Audit log" columns={auditColumns} rows={auditRows} rowKey={(a) => a.audit_id} empty={<Empty compact icon="history" message="No audited changes match." />} />
        )}
      </div>

      <ConfirmDialog
        open={!!undoing}
        title="Undo this change?"
        description={
          undoing ? (
            <>
              <code>{undoing.action}</code> by {actorLabel(undoing.actor)}, {relativeTime(undoing.at)}. The server reverts it and writes a new audit entry. If the record changed
              since, the server refuses and nothing is changed.
            </>
          ) : undefined
        }
        confirmLabel="Undo change"
        tone="danger"
        busy={busy}
        onConfirm={() => void undo()}
        onCancel={() => setUndoing(null)}
      >
        {undoing ? (
          <div className="fs-diff">
            <pre>{show(undoing.before)}</pre>
            <pre>{show(undoing.after)}</pre>
          </div>
        ) : null}
      </ConfirmDialog>
      {tab === 'audit' ? (
        <p className="fs-hint fs-row" style={{ gap: 6 }}>
          <Icon name="info" size={13} /> The audit API has no reason field for undo yet, so no reason is asked for here.
        </p>
      ) : null}
    </div>
  );
}
