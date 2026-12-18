import { useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, ErrorState, Icon, Loading, PageHeader, PriorityBadge, StatusPill } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useNow } from '../../../hooks/useNow';
import { formatDateTime } from '../../../lib/format';
import { stageOf, type Stage } from '../../../lib/status';
import { loadMyJobs, type JobRow } from '../data';
import { OfferActions } from '../OfferActions';
import { SlaBadge } from '../SlaBadge';

const COLUMNS: { key: string; title: string; stages: Stage[]; tone: string }[] = [
  { key: 'todo', title: 'To-do', stages: ['todo', 'intake', 'blocked'], tone: 'info' },
  { key: 'active', title: 'In progress', stages: ['active'], tone: 'success' },
  { key: 'review', title: 'Review', stages: ['review'], tone: 'warning' },
  { key: 'done', title: 'Done', stages: ['done', 'cancelled'], tone: 'neutral' },
];

/**
 * Engineer Kanban (FSA-324): To-do → In progress → Review → Done, from the engineer's real job states.
 * Columns are read-only views: moving a job happens through the documented actions (Start visit, Finish job);
 * there is no drag-to-change-state, because the backend state machine owns transitions.
 */
export default function JobBoard() {
  const load = useCallback(() => loadMyJobs(), []);
  const jobs = useApi(load);
  const now = useNow();
  const grouped = useMemo(() => {
    const rows = jobs.status === 'ready' ? jobs.data.data : [];
    return COLUMNS.map((c) => ({ ...c, rows: rows.filter((r) => c.stages.includes(stageOf(r.wo.status))) }));
  }, [jobs]);

  const offers = jobs.status === 'ready' ? jobs.data.data.filter((r) => r.wo.offer_id) : [];

  if (jobs.status === 'loading') return <Loading label="Loading your board…" variant="cards" />;
  if (jobs.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load your board" detail={jobs.error} onRetry={jobs.reload} />
      </div>
    );

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Engineer workspace"
        title="Job board"
        description="Every job you own, by stage. Jobs move when you start a visit, confirm a visit log and the customer signs off."
        actions={
          <Button variant="secondary" icon="refresh" onClick={jobs.reload}>
            Refresh
          </Button>
        }
      />

      <Card icon="mail" title="Offers inbox" subtitle="Jobs offered to you. Accept or decline before the offer runs out.">
        {offers.length === 0 ? (
          <Empty compact icon="mail" message="No job is waiting for your answer." />
        ) : (
          <div className="fs-stack-sm">
            {offers.map((r) => (
              <div key={r.wo.wo_id} className="fs-stack-sm">
                <Link to={`/engineer/jobs/${r.wo.wo_id}`} className="fs-link">
                  {r.ticket?.summary ?? r.wo.ticket_id}
                </Link>
                <OfferActions wo={r.wo} onDone={jobs.reload} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="fs-board fs-board-all" role="list" aria-label="Job board">
        {grouped.map((col) => (
          <section key={col.key} className="fs-kanban-col" role="listitem" aria-label={`${col.title}, ${col.rows.length} jobs`}>
            <div className="fs-kanban-head">
              <span className="fs-row" style={{ gap: 8 }}>
                <span className="fs-dot" style={{ background: `var(--${col.tone === 'neutral' ? 'muted-2' : col.tone === 'success' ? 'green' : col.tone === 'warning' ? 'amber' : 'blue'})` }} />
                {col.title}
              </span>
              <Badge>{col.rows.length}</Badge>
            </div>
            {col.rows.length === 0 ? <p className="fs-muted fs-small" style={{ textAlign: 'center', padding: '24px 8px' }}>No jobs</p> : col.rows.map((r) => <BoardCard key={r.wo.wo_id} row={r} now={now} />)}
          </section>
        ))}
      </div>
    </div>
  );
}

function BoardCard({ row, now }: { row: JobRow; now: number }) {
  const { wo, ticket, pack } = row;
  return (
    <Link to={`/engineer/jobs/${wo.wo_id}`} className="fs-kanban-card">
      <div className="fs-row-between">
        <span className="fs-mono fs-muted">{wo.wo_id}</span>
        <PriorityBadge priority={pack?.priority ?? ticket?.priority} />
      </div>
      <strong className="fs-h3" style={{ lineHeight: 1.35 }}>{ticket?.summary ?? wo.ticket_id}</strong>
      <span className="fs-small fs-muted">
        <Icon name="calendar" size={13} style={{ verticalAlign: '-2px' }} /> {formatDateTime(wo.scheduled_at)}
      </span>
      <div className="fs-row-between">
        <StatusPill status={wo.status} />
        {pack ? <SlaBadge due={pack.sla_due_at} now={now} compact /> : null}
      </div>
    </Link>
  );
}
