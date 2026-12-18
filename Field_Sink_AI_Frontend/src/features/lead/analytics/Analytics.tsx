import { useCallback } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Odometer, Card, Empty, ErrorState, KeyValues, Loading, PageHeader } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { formatDate, humanize } from '../../../lib/format';

const pct = (part: number | null | undefined) => (part == null ? '—' : `${Math.round(part * 100)}%`);

/** Chat, speed, rating and learning numbers (GET /lead/analytics), all counted in the database. */
export default function Analytics() {
  const load = useCallback(async () => unwrap(await api.GET('/lead/analytics', {})), []);
  const data = useApi(load);
  if (data.status === 'loading') return <Loading variant="cards" />;
  if (data.status === 'error') return <ErrorState title="Could not load the numbers" detail={data.error} onRetry={data.reload} />;
  const a = data.data;
  return (
    <div className="fs-page">
      <PageHeader eyebrow="Operations" title="Analytics" />
      <div className="fs-grid-2" style={{ alignItems: 'start' }}>
        <Card icon="chart" title="Chat">
          <KeyValues
            items={[
              { label: 'Chats started', value: a.chats_started },
              { label: 'Became a ticket', value: a.chats_with_ticket },
              { label: 'Minutes to a ticket', value: a.minutes_to_ticket ?? '—' },
            ]}
          />
        </Card>
        <Card icon="alert" title="Where chats stopped">
          {a.drop_offs.length ? (
            <ul className="fs-list fs-small">
              {a.drop_offs.map((d) => (
                <li key={d.step}>
                  <span>{d.step}</span>
                  <strong>{d.chats}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <Empty compact icon="checkCircle" message="No unfinished chats." />
          )}
        </Card>
        <Card icon="star" title="Ratings by week">
          {a.ratings_by_week.length ? (
            <ul className="fs-list fs-small">
              {a.ratings_by_week.map((w) => (
                <li key={w.week}>
                  <span>Week of {formatDate(w.week)}</span>
                  <strong>
                    <Odometer value={w.stars} decimals={2} format={(n) => `${n} / 5`} /> ({w.ratings})
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <Empty compact icon="star" message="No ratings yet." />
          )}
        </Card>
        <Card icon="repeat" title="Learning and proof">
          <KeyValues
            items={[
              { label: 'Learned cases', value: a.cases },
              { label: 'Duplicates joined', value: a.duplicates_linked },
              { label: 'Proven fix used first', value: a.fast_path_hits },
              { label: 'Shadow check disagreed', value: pct(a.shadow_disagreement) },
              { label: 'Repeat faults', value: a.repeat_faults },
              { label: 'Photos flagged', value: a.proof_flags },
            ]}
          />
        </Card>
        <Card icon="checkCircle" title="Last evaluation">
          {a.evaluation ? (
            <KeyValues items={Object.entries(a.evaluation).map(([k, v]) => ({ label: humanize(k), value: String(v) }))} />
          ) : (
            <Empty compact icon="chart" message="No evaluation has been run." />
          )}
        </Card>
      </div>
    </div>
  );
}
