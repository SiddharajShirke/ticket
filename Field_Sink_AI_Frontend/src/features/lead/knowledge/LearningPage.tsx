import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import type { components } from '../../../api/generated/schema';
import { Badge, Card, Empty, ErrorState, Loading, Notice, PageHeader, StatTile, Table, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';

type Overview = components['schemas']['LearningOverview'];
type LearnedCase = Overview['cases'][number];

const TIER_NAMES: Record<string, string> = {
  tier1: 'Proven fix, same fault',
  tier2: 'Proven fix, similar problem',
  tier3: 'Manuals',
  facts_only: 'Job records only',
  no_answer: 'No answer',
};

const caseColumns: Column<LearnedCase>[] = [
  { key: 'case_id', header: 'Case', render: (c) => <code>{c.case_id}</code> },
  { key: 'status', header: 'Status', render: (c) => <Badge tone={c.status === 'active' ? 'success' : c.status === 'quarantined' || c.status === 'demoted' ? 'danger' : 'neutral'}>{c.status}</Badge> },
  { key: 'fix', header: 'Fix', render: (c) => c.fix ?? '' },
  { key: 'successes', header: 'Worked', render: (c) => String(c.successes ?? 0) },
  { key: 'failures', header: 'Failed', render: (c) => String(c.failures ?? 0) },
  { key: 'caution', header: '', render: (c) => (c.caution ? <Badge tone="warning">Caution</Badge> : null) },
];

/** What the system has learned, how the proven fixes are doing, and suggestions the lead may act on (K12).
 * The page only reads. Approving happens in Approvals, settings in Settings, undo in Escalations & audit. */
export default function LearningPage() {
  const load = useCallback(async () => unwrap(await api.GET('/learning/overview', {})), []);
  const overview = useApi(load);

  if (overview.status === 'loading') return <Loading />;
  if (overview.status === 'error') return <ErrorState detail={overview.error} onRetry={overview.reload} />;
  const { funnel, cases, fast_path: fast, answers_by_tier: tiers, suggestions } = overview.data;
  const count = (key: string) => funnel[key] ?? 0;
  const threshold = suggestions.threshold;

  return (
    <div className="fs-page">
      <PageHeader eyebrow="Knowledge" title="Learning" description="Fixes learned from finished jobs, how they work out, and what the system suggests. Nothing here changes by itself." />

      <div className="fs-grid-4">
        <StatTile label="Waiting for you" value={count('candidate') + count('lessons_waiting')} icon="approve" foot={`${count('lessons_waiting')} lesson(s) among them`} />
        <StatTile label="On probation" value={count('probation')} icon="clock" foot="Need more successes" />
        <StatTile label="Proven" value={count('active')} icon="check" tone="success" foot={`${count('lessons_active')} known pitfall(s) too`} />
        <StatTile label="Stopped" value={count('demoted') + count('quarantined')} icon="alert" tone={count('demoted') + count('quarantined') ? 'warning' : 'success'} foot={`${count('stale')} stale after a document changed`} />
      </div>

      {fast.enabled ? (
        <Notice tone="info" title="The fast path is on">
          Proven fixes are offered first. In the last {fast.window_days} days {fast.failed ?? 0} of {fast.followed ?? 0} followed fixes failed; it switches itself off at {Math.round((fast.failure_limit ?? 0) * 100)}%.
        </Notice>
      ) : (
        <Notice tone="danger" title="The fast path is off">
          {fast.last_switched_off ? `It switched itself off${fast.last_switched_off.reason ? `: ${fast.last_switched_off.reason}` : ''}. ` : ''}
          Check the cases below, then switch it back on in <Link to="/lead/settings">Settings</Link>.
        </Notice>
      )}

      <div className="fs-split">
        <Card title="Learned fixes" subtitle="Newest first">
          <Table caption="Learned fixes" columns={caseColumns} rows={cases} rowKey={(c) => c.case_id} empty={<Empty compact icon="book" message="Nothing learned yet." />} />
        </Card>
        <div className="fs-stack" style={{ gap: 16 }}>
          <Card title="Copilot answers" subtitle="Last 30 days, by where the answer came from">
            {Object.keys(tiers).length ? (
              <ul>
                {Object.entries(tiers).map(([tier, n]) => (
                  <li key={tier}>
                    {TIER_NAMES[tier] ?? tier}: <strong>{n}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty compact icon="chat" message="No Copilot answers yet." />
            )}
          </Card>
          <Card title="Suggestions" subtitle="For you to decide">
            <p>
              Duplicate threshold: <strong>{threshold.current}</strong>
              {threshold.suggested != null && threshold.suggested !== threshold.current ? (
                <>
                  {' '}
                  could be <strong>{threshold.suggested}</strong>. {threshold.why} Change it in <Link to="/lead/settings">Settings</Link> if you agree.
                </>
              ) : (
                <> . {threshold.why}</>
              )}
            </p>
            {suggestions.duplicates.length ? (
              <ul>
                {suggestions.duplicates.map((d) => (
                  <li key={`${d.case_id}-${d.similar_to}`}>
                    <code>{d.case_id}</code> and <code>{d.similar_to}</code> look alike ({Math.round((d.similarity ?? 0) * 100)}%)
                    {d.model_says ? `; the model thinks they are ${d.model_says}` : ''}.
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="fs-muted">
              Every approval and setting change can be undone in <Link to="/lead/escalations">Escalations &amp; audit</Link>.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
