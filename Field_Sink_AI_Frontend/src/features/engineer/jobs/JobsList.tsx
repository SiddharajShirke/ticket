import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Empty, ErrorState, Icon, Loading, Notice, PageHeader, SearchInput, StatTile, Tabs } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useNow } from '../../../hooks/useNow';
import { useOnline } from '../../../hooks/useOnline';
import { formatDateTime } from '../../../lib/format';
import { isAwaitingSignoff, priorityRank, stageOf } from '../../../lib/status';
import { useSession } from '../../../app/providers/session';
import { bucketOf, loadMyJobs, type Bucket } from '../data';
import { JobCard } from './JobCard';
import { OfferActions } from '../OfferActions';

const EMPTY: Record<Bucket, { title: string; message: string }> = {
  today: { title: 'Nothing scheduled for today', message: 'No jobs are in progress or due today. Check Upcoming for your next assigned visits.' },
  upcoming: { title: 'No upcoming visits', message: 'No future jobs are assigned to you yet. New assignments appear here and in your notifications.' },
  done: { title: 'No finished jobs yet', message: 'Jobs you have finished, including those waiting for customer sign-off, appear here.' },
};

/** Engineer home: My jobs with Today / Upcoming / Done (FSA-202, artefact "My Jobs"). */
export default function JobsList() {
  const { user } = useSession();
  const load = useCallback(() => loadMyJobs(), []);
  const jobs = useApi(load);
  const now = useNow();
  const online = useOnline();
  const [tab, setTab] = useState<Bucket>('today');
  const [query, setQuery] = useState('');

  const all = useMemo(() => (jobs.status === 'ready' ? jobs.data.data : []), [jobs]);
  const counts = useMemo(() => {
    const c: Record<Bucket, number> = { today: 0, upcoming: 0, done: 0 };
    all.forEach((r) => c[bucketOf(r.wo, now)]++);
    return c;
  }, [all, now]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((r) => bucketOf(r.wo, now) === tab)
      .filter((r) => !q || [r.wo.wo_id, r.wo.ticket_id, r.ticket?.summary, r.ticket?.asset_id].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (tab === 'done') return (b.wo.scheduled_at ?? '').localeCompare(a.wo.scheduled_at ?? '');
        const p = priorityRank(a.pack?.priority ?? a.ticket?.priority) - priorityRank(b.pack?.priority ?? b.ticket?.priority);
        return p || (a.wo.scheduled_at ?? '9').localeCompare(b.wo.scheduled_at ?? '9');
      });
  }, [all, tab, query, now]);

  if (jobs.status === 'loading') return <Loading label="Loading your jobs…" variant="cards" />;
  if (jobs.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load your jobs" detail={jobs.error} onRetry={jobs.reload} />
      </div>
    );

  const { stale, savedAt } = jobs.data;
  const waiting = all.filter((r) => isAwaitingSignoff(r.wo.status)).length;
  const active = all.filter((r) => stageOf(r.wo.status) === 'active');
  const next = all
    .filter((r) => stageOf(r.wo.status) === 'todo' && r.wo.scheduled_at)
    .sort((a, b) => a.wo.scheduled_at!.localeCompare(b.wo.scheduled_at!))[0];
  const firstName = user?.name?.split(' ')[0];

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Engineer workspace"
        title={firstName ? `Good to see you, ${firstName}` : 'My jobs'}
        description="Your assigned work orders, visit packs and close-outs in one place."
        actions={
          <>
            {waiting ? <span className="fs-waiting">{waiting} waiting for sign-off</span> : null}
            <Button variant="secondary" icon="refresh" onClick={jobs.reload}>
              Refresh
            </Button>
            <Link to="/engineer/board" className="fs-btn fs-btn-secondary">
              <Icon name="board" size={17} /> Job board
            </Link>
          </>
        }
      />

      {stale ? (
        <Notice tone="warning" icon="wifiOff" title={online ? 'Showing saved jobs' : 'Offline mode: showing saved jobs'}>
          The server could not be reached. This list was saved on this device {savedAt ? `at ${formatDateTime(new Date(savedAt).toISOString())}` : 'earlier'}.
        </Notice>
      ) : null}

      <div className="fs-grid-4">
        <StatTile label="Assigned to you" value={all.length} icon="jobs" foot="All open and recent jobs" />
        <StatTile label="In progress" value={active.length} icon="play" tone="success" foot={active[0] ? `${active[0].wo.wo_id} active now` : 'No visit started'} />
        <StatTile label="Awaiting customer review" value={waiting} icon="clock" tone="warning" foot="Customer reviews and closes in the app" />
        <StatTile label="Next visit" value={next ? new Date(next.wo.scheduled_at!).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—'} icon="calendar" tone="info" foot={next ? `${next.wo.wo_id} · ${formatDateTime(next.wo.scheduled_at)}` : 'Nothing scheduled'} />
      </div>

      <div className="fs-row-between fs-wrap">
        <Tabs
          label="Filter jobs"
          value={tab}
          onChange={setTab}
          items={[
            { key: 'today', label: 'Today', count: counts.today },
            { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
            { key: 'done', label: 'Done', count: counts.done },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="Search ticket, work order, asset" label="Search jobs" />
      </div>

      {rows.length === 0 ? (
        <div className="fs-card">
          <Empty
            icon="jobs"
            title={all.length === 0 ? 'No jobs assigned to you yet' : query ? 'No matching jobs' : EMPTY[tab].title}
            message={all.length === 0 ? 'No jobs assigned to you yet. When the triage agent assigns a work order, it appears here with its visit pack.' : query ? 'Try another ticket, work order or asset.' : EMPTY[tab].message}
          />
        </div>
      ) : (
        <div className="fs-job-grid" role="tabpanel" aria-label={`${tab} jobs`}>
          {rows.map((r) => (
            <div key={r.wo.wo_id} className="fs-stack-sm">
              <OfferActions wo={r.wo} onDone={jobs.reload}>
                <JobCard row={r} now={now} />
              </OfferActions>
            </div>
          ))}
        </div>
      )}

      <Notice tone="neutral" icon="wifiOff" title="Works offline">
        Opened jobs and visit packs are saved on this device. Notes written without a connection are kept as drafts and sync automatically when you are back online.
      </Notice>
    </div>
  );
}
