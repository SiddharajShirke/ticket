import { useCallback } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Badge, Card, Empty, ErrorState, Loading } from '../../components';
import { useApi } from '../../hooks/useApi';

/** Earlier repairs of this fault, what worked and what was already tried (GET /tickets/{id}/seen-before). */
export function SeenBefore({ ticketId }: { ticketId: string }) {
  const load = useCallback(async () => unwrap(await api.GET('/tickets/{id}/seen-before', { params: { path: { id: ticketId } } })), [ticketId]);
  const seen = useApi(load);
  let body;
  if (seen.status === 'loading') body = <Loading />;
  else if (seen.status === 'error') body = <ErrorState title="Could not load earlier cases" detail={seen.error} onRetry={seen.reload} />;
  else {
    const { times, past_repairs, worked, failed, already_tried } = seen.data;
    const lines = [
      ...already_tried.map((c) => ({ tone: 'red' as const, label: 'Already tried, did not work', text: c.fix })),
      ...worked.map((c) => ({ tone: 'green' as const, label: `Worked ${c.successes} of ${(c.successes ?? 0) + (c.failures ?? 0)}${c.caution ? ' · use with care' : ''}`, text: c.fix })),
      ...failed.map((c) => ({ tone: 'amber' as const, label: c.note ?? 'Has failed before', text: c.fix })),
      ...past_repairs.map((c) => ({ tone: 'violet' as const, label: 'Earlier repair', text: c.fix })),
    ];
    body = lines.length ? (
      <div className="fs-stack-sm">
        {times > 0 ? <p className="fs-small fs-muted" style={{ margin: 0 }}>This fault was repaired {times} time(s) before.</p> : null}
        {lines.map((l, i) => (
          <div key={i}>
            <Badge tone={l.tone}>{l.label}</Badge>
            <p className="fs-small" style={{ margin: '4px 0 0' }}>{l.text}</p>
          </div>
        ))}
      </div>
    ) : (
      <Empty compact icon="repeat" message="No earlier case of this fault is recorded." />
    );
  }
  return (
    <Card icon="repeat" title="Seen before" subtitle="Earlier cases of this fault">
      {body}
    </Card>
  );
}
