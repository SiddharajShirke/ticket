import { useCallback } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Card, Empty, ErrorState, Loading } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { humanize } from '../../../lib/format';

/** What the system has learned lately. Read only (FSA-650). */
export function LearnedCases() {
  const load = useCallback(async () => unwrap(await api.GET('/learning/cases', {})), []);
  const cases = useApi(load);
  return (
    <Card icon="repeat" title="Learned fixes">
      {cases.status === 'loading' ? <Loading /> : null}
      {cases.status === 'error' ? <ErrorState title="Could not load learned fixes" detail={cases.error} onRetry={cases.reload} /> : null}
      {cases.status === 'ready' && !cases.data.items.length ? <Empty compact icon="repeat" message="Nothing learned yet." /> : null}
      {cases.status === 'ready' && cases.data.items.length ? (
        <ul className="fs-list fs-small">
          {cases.data.items.map((c) => (
            <li key={c.case_id}>
              <span style={{ minWidth: 0 }}>
                <Badge tone={c.status === 'demoted' ? 'red' : c.caution ? 'amber' : 'violet'}>{humanize(c.status)}</Badge>
                <span style={{ display: 'block' }}>{c.fix}</span>
                <span className="fs-muted">
                  Worked {c.successes ?? 0}, failed {c.failures ?? 0}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
