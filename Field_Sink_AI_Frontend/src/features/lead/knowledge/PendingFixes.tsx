import { useCallback, useState } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, ErrorState, Loading, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage } from '../../../lib/format';

/** Learned fixes, and lessons from fixes that did not work, that passed the automatic checks.
 * Nothing reaches the knowledge base until the lead approves it. An approved lesson is shown to engineers as a
 * known pitfall. */
export function PendingFixes() {
  const load = useCallback(async () => unwrap(await api.GET('/learning/approvals', {})), []);
  const pending = useApi(load);
  const toast = useToast();
  const [busy, setBusy] = useState('');

  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    try {
      unwrap(await api.POST('/learning/approvals/{id}/decide', { params: { path: { id }, header: { 'Idempotency-Key': crypto.randomUUID() } }, body: { approve } }));
      toast.success(approve ? 'Added to the knowledge base' : 'Rejected. It will not be shown.');
      pending.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy('');
    }
  };

  if (pending.status === 'loading') return <Loading />;
  if (pending.status === 'error') return <ErrorState detail={pending.error} onRetry={pending.reload} />;
  return (
    <Card title="Fixes and lessons waiting for your approval" subtitle="Learned from finished jobs">
      {pending.data.items.length ? (
        <ul>
          {pending.data.items.map((c) => (
            <li key={c.case_id}>
              <div className="fs-row">
                <strong>{c.ticket_id}</strong>
                {c.kind === 'lesson' ? <Badge tone="warning">Lesson: a fix that did not work</Badge> : <Badge tone="success">Fix that worked</Badge>}
              </div>
              <div>{c.fix}</div>
              {c.note ? <div className="fs-muted">{c.note}</div> : null}
              <div className="fs-row">
                <Button size="sm" busy={busy === c.case_id} onClick={() => void decide(c.case_id, true)}>
                  Approve
                </Button>
                <Button size="sm" variant="ghost" disabled={busy === c.case_id} onClick={() => void decide(c.case_id, false)}>
                  Reject
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fs-muted">Nothing is waiting.</p>
      )}
    </Card>
  );
}
