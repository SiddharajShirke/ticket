import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Card, Empty, ErrorState, Loading, PageHeader, PriorityBadge, StatusPill } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { formatDateTime } from '../../../lib/format';

type Job = components['schemas']['CalendarJob'];

function JobLine({ job }: { job: Job }) {
  return (
    <Link to={`/engineer/jobs/${job.wo_id}`} className="fs-ticket-row" aria-label={`${job.summary ?? job.ticket_id}, ${job.ticket_id}`}>
      <span>
        <strong>{job.summary ?? job.ticket_id}</strong>
        <span className="fs-muted fs-small">
          {' '}
          · {job.ticket_id}
          {job.serial_no ? ` · ${job.serial_no}` : ''}
          {job.address ? ` · ${job.address}` : ''}
        </span>
      </span>
      <span className="fs-row" style={{ gap: 8 }}>
        {job.scheduled_at ? <span className="fs-muted fs-tiny">{formatDateTime(job.scheduled_at).split(',').pop()}</span> : null}
        {job.priority ? <PriorityBadge priority={job.priority} /> : null}
        <StatusPill status={job.status} />
      </span>
    </Link>
  );
}

/** The engineer's accepted jobs by day: today first, then the days ahead, then jobs with no visit time yet. */
export default function Calendar() {
  const load = useCallback(async () => unwrap(await api.GET('/engineer/calendar', {})), []);
  const cal = useApi(load);
  if (cal.status === 'loading') return <Loading label="Loading your calendar…" variant="cards" />;
  if (cal.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load your calendar" detail={cal.error} onRetry={cal.reload} />
      </div>
    );
  const { days, unscheduled } = cal.data;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="fs-page">
      <PageHeader eyebrow="Engineer workspace" title="My calendar" description="Jobs you have accepted, by visit day." />
      {days.length === 0 && unscheduled.length === 0 ? <Empty icon="calendar" message="No accepted jobs are waiting for you." /> : null}
      {days.map((d) => (
        <Card key={d.date} title={d.date === today ? `Today · ${d.date}` : d.date}>
          <div className="fs-stack-sm">
            {d.jobs.map((j) => (
              <JobLine key={j.wo_id} job={j} />
            ))}
          </div>
        </Card>
      ))}
      {unscheduled.length ? (
        <Card title="Visit time not set yet">
          <div className="fs-stack-sm">
            {unscheduled.map((j) => (
              <JobLine key={j.wo_id} job={j} />
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
