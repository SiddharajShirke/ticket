import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, ConfirmDialog, Drawer, Empty, ErrorState, Icon, KeyValues, Loading, Notice, PageHeader, PriorityBadge, SearchInput, StatusPill, Table, Tabs, TextArea, useToast, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, formatDateTime, formatMoney, humanize, relativeTime } from '../../../lib/format';
import { listApprovals, ticketsById, type Approval, type Ticket } from '../shared/data';

interface Row {
  approval: Approval;
  ticket: Ticket | null;
}
type Tab = 'pending' | 'decided';

async function loadQueue(): Promise<Row[]> {
  const all = await listApprovals();
  const tickets = await ticketsById(all.map((a) => a.ticket_id));
  return all.map((approval) => ({ approval, ticket: tickets.get(approval.ticket_id) ?? null }));
}

const isLate = (a: Approval) => !!a.due_at && new Date(a.due_at).getTime() < Date.now();

/**
 * Approvals queue (FSA-316 lead approvals, FSA-324 reject requires reason).
 * API: GET /approvals, POST /approvals/{id}/decide (409 when someone else already decided).
 * The threshold that sends a work order here is backend policy (approval.cost_threshold); the UI only shows the queue.
 */
export default function ApprovalsQueue() {
  const load = useCallback(() => loadQueue(), []);
  const queue = useApi(load);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>('pending');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [openId, setOpenId] = useState<string | null>(params.get('open'));
  const [confirm, setConfirm] = useState<'approve' | 'reject' | null>(null);
  const [note, setNote] = useState('');
  const [noteTouched, setNoteTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => (queue.status === 'ready' ? queue.data : []), [queue]);
  const kinds = useMemo(() => [...new Set(rows.map((r) => r.approval.kind))], [rows]);
  const pending = rows.filter((r) => r.approval.status === 'pending');
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => (tab === 'pending' ? r.approval.status === 'pending' : r.approval.status !== 'pending'))
      .filter((r) => kind === 'all' || r.approval.kind === kind)
      .filter((r) => !q || [r.approval.ticket_id, r.approval.approval_id, r.ticket?.summary].some((v) => v?.toLowerCase().includes(q)));
  }, [rows, tab, kind, query]);
  const open = rows.find((r) => r.approval.approval_id === openId) ?? null;

  useEffect(() => {
    if (params.get('open')) {
      params.delete('open');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const close = () => {
    setOpenId(null);
    setConfirm(null);
    setNote('');
    setNoteTouched(false);
    setError(null);
  };

  async function decide(decision: 'approve' | 'reject' | 'hold') {
    if (!open) return;
    if (decision !== 'approve' && !note.trim()) {
      setNoteTouched(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      unwrap(
        await api.POST('/approvals/{id}/decide', {
          params: { path: { id: open.approval.approval_id } },
          body: { decision, ...(note.trim() ? { note: note.trim() } : {}) },
        }),
      );
      toast.success(decision === 'approve' ? 'Approved' : decision === 'hold' ? 'Put on hold' : 'Rejected', `${open.ticket?.summary ?? open.approval.ticket_id}. The decision is recorded in the audit log.`);
      close();
      queue.reload();
    } catch (e) {
      const msg = errorMessage(e, 'The decision could not be saved.');
      setConfirm(null);
      setError(/already decided|conflict/i.test(msg) ? `${msg}. Someone else already decided this approval. The list has been refreshed.` : msg);
      queue.reload();
    } finally {
      setBusy(false);
    }
  }

  if (queue.status === 'loading') return <Loading label="Loading approvals…" />;
  if (queue.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load approvals" detail={queue.error} onRetry={queue.reload} />
      </div>
    );

  const columns: Column<Row>[] = [
    {
      key: 'ticket',
      header: 'Request',
      render: (r) => (
        <div style={{ minWidth: 0 }}>
          <strong style={{ color: 'var(--ink)' }}>{r.ticket?.summary ?? r.approval.ticket_id}</strong>
          <div className="fs-muted fs-small">
            {r.approval.ticket_id} · {r.approval.approval_id}
          </div>
        </div>
      ),
      sortValue: (r) => r.ticket?.summary ?? r.approval.ticket_id,
    },
    { key: 'kind', header: 'Type', render: (r) => <Badge tone="violet">{humanize(r.approval.kind)}</Badge>, sortValue: (r) => r.approval.kind },
    { key: 'priority', header: 'Priority', render: (r) => <PriorityBadge priority={r.ticket?.priority} />, sortValue: (r) => r.ticket?.priority ?? '' },
    {
      key: 'cost',
      header: 'Estimated cost',
      align: 'right',
      render: (r) => (r.approval.est_cost != null ? <span className="fs-money">{formatMoney(r.approval.est_cost)}</span> : <span className="fs-muted">Not applicable</span>),
      sortValue: (r) => r.approval.est_cost ?? -1,
    },
    {
      key: 'due',
      header: tab === 'pending' ? 'Due' : 'Status',
      render: (r) =>
        tab === 'pending' ? (
          r.approval.due_at ? (
            <Badge tone={isLate(r.approval) ? 'danger' : 'neutral'}>
              <Icon name="clock" size={12} /> {isLate(r.approval) ? 'Overdue ' : ''}
              {relativeTime(r.approval.due_at)}
            </Badge>
          ) : (
            <span className="fs-muted">No due time</span>
          )
        ) : (
          <StatusPill status={r.approval.status} />
        ),
      sortValue: (r) => r.approval.due_at ?? '9',
    },
    {
      key: 'act',
      header: '',
      align: 'right',
      render: (r) => (
        <Button size="sm" variant={tab === 'pending' ? 'secondary' : 'ghost'} onClick={() => setOpenId(r.approval.approval_id)}>
          {tab === 'pending' ? 'Review' : 'View'}
        </Button>
      ),
    },
  ];

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Operations"
        title="Approvals"
        description="Work orders above the cost threshold and proposed knowledge-base entries wait here for your decision."
        actions={
          <Button variant="secondary" icon="refresh" onClick={queue.reload}>
            Refresh
          </Button>
        }
      />

      {error && !open ? (
        <Notice tone="danger" title="Decision not saved">
          {error}
        </Notice>
      ) : null}

      <div className="fs-card">
        <div className="fs-filters">
          <Tabs
            label="Approval status"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'pending', label: 'Waiting', count: pending.length },
              { key: 'decided', label: 'Decided', count: rows.length - pending.length },
            ]}
          />
          <span style={{ flex: 1 }} />
          <select className="fs-select" aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)} style={{ width: 170 }}>
            <option value="all">All types</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {humanize(k)}
              </option>
            ))}
          </select>
          <SearchInput value={query} onChange={setQuery} placeholder="Search ticket or summary" label="Search approvals" />
        </div>
        <Table
          caption="Approvals"
          columns={columns}
          rows={visible}
          rowKey={(r) => r.approval.approval_id}
          onRowClick={(r) => setOpenId(r.approval.approval_id)}
          empty={<Empty compact icon="approve" message={tab === 'pending' ? 'Nothing is waiting for approval.' : 'No decided approvals yet.'} />}
        />
      </div>

      <Drawer
        open={!!open}
        onClose={close}
        title={open ? (open.ticket?.summary ?? open.approval.ticket_id) : ''}
        subtitle={open ? `${humanize(open.approval.kind)} approval · ${open.approval.approval_id}` : undefined}
        footer={
          open && open.approval.status === 'pending' ? (
            <>
              <Button variant="danger-outline" icon="x" onClick={() => setConfirm('reject')}>
                Reject
              </Button>
              <Button variant="secondary" icon="clock" onClick={() => void decide('hold')}>
                Hold
              </Button>
              <Button icon="check" onClick={() => setConfirm('approve')}>
                Approve
              </Button>
            </>
          ) : undefined
        }
      >
        {open ? (
          <div className="fs-stack">
            {error ? (
              <Notice tone="danger" title="Decision not saved">
                {error}
              </Notice>
            ) : null}
            <div className="fs-row fs-wrap" style={{ gap: 8 }}>
              <StatusPill status={open.approval.status} />
              <PriorityBadge priority={open.ticket?.priority} />
              {open.ticket ? <StatusPill status={open.ticket.status} /> : null}
            </div>
            <KeyValues
              items={[
                { label: 'Estimated cost', value: open.approval.est_cost != null ? formatMoney(open.approval.est_cost) : 'Not applicable' },
                { label: 'Due', value: open.approval.due_at ? `${formatDateTime(open.approval.due_at)} (${relativeTime(open.approval.due_at)})` : 'No due time' },
                { label: 'Ticket', value: <Link className="fs-link" to={`/lead/tickets/${open.approval.ticket_id}`}>{open.approval.ticket_id}</Link> },
                { label: 'Equipment', value: open.ticket ? <code>{open.ticket.asset_id}</code> : '—' },
                { label: 'Fault code', value: open.ticket?.fault_id ? <code>{open.ticket.fault_id}</code> : 'Not identified' },
                { label: 'Reported', value: open.ticket ? formatDateTime(open.ticket.created_at) : '—' },
              ]}
            />
            <Notice tone="neutral" title="What the API provides">
              The approval record carries the total estimate only. A cost breakdown (parts, labour, travel) is not in the contract yet, so it is not shown here. Open the
              ticket for its full history before deciding.
            </Notice>
            <Link to={`/lead/tickets/${open.approval.ticket_id}`} className="fs-btn fs-btn-secondary fs-btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Icon name="external" size={14} /> Open ticket 360
            </Link>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={confirm === 'approve'}
        title="Approve this work order?"
        description={open ? `${open.ticket?.summary ?? open.approval.ticket_id}${open.approval.est_cost != null ? ` · ${formatMoney(open.approval.est_cost)}` : ''}` : undefined}
        confirmLabel="Approve"
        busy={busy}
        onConfirm={() => void decide('approve')}
        onCancel={() => setConfirm(null)}
      >
        <TextArea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'reject'}
        title="Reject this request?"
        description="The reason is saved with the decision and shown in the ticket history."
        confirmLabel="Reject"
        tone="danger"
        busy={busy}
        onConfirm={() => void decide('reject')}
        onCancel={() => setConfirm(null)}
      >
        <TextArea
          label="Reason for rejecting"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => setNoteTouched(true)}
          rows={3}
          required
          error={noteTouched && !note.trim() ? 'A reason is required to reject.' : undefined}
        />
      </ConfirmDialog>
    </div>
  );
}
