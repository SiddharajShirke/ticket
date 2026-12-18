import { useCallback, useState } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, ErrorState, Loading, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, relativeTime } from '../../../lib/format';

type Run = components['schemas']['IngestionRun'];

/** What happened to each uploaded file: waiting, loaded (with passage count), unchanged, or failed with the step
 * and the reason. A failed upload can be loaded again with Retry. API: GET /kb/ingestion-runs and
 * POST /kb/ingestion-runs/{run_id}/retry. */
export function IngestionRuns({ refreshKey }: { refreshKey: number }) {
  // refreshKey changes after an upload, so the new row shows at once
  const load = useCallback(async () => {
    void refreshKey;
    return unwrap(await api.GET('/kb/ingestion-runs', { params: { query: { limit: 10 } } }));
  }, [refreshKey]);
  const runs = useApi(load);
  const toast = useToast();
  const [busy, setBusy] = useState('');

  const retry = async (runId: string) => {
    setBusy(runId);
    try {
      unwrap(await api.POST('/kb/ingestion-runs/{run_id}/retry', { params: { path: { run_id: runId } } }));
      toast.success('Queued again');
      runs.reload();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not retry'));
    } finally {
      setBusy('');
    }
  };

  if (runs.status === 'loading') return <Loading />;
  if (runs.status === 'error') return <ErrorState detail={runs.error} onRetry={runs.reload} />;

  return (
    <Card
      icon="refresh"
      title="Uploads"
      subtitle="The last ten files and what the ingestion pipeline did with them"
      actions={
        <Button size="sm" variant="ghost" icon="refresh" onClick={runs.reload}>
          Refresh
        </Button>
      }
    >
      {runs.data.items.length === 0 ? (
        <p className="fs-muted">No uploads yet.</p>
      ) : (
        <ul className="fs-stack-sm" aria-label="Uploads">
          {runs.data.items.map((run) => (
            <li key={run.run_id}>
              <div className="fs-row">
                <strong>{run.title || run.doc_id || run.run_id}</strong>
                <RunBadge run={run} />
                <span className="fs-muted fs-small">{relativeTime(run.started_at)}</span>
              </div>
              {run.file_name ? <div className="fs-muted fs-small fs-mono">{run.file_name}</div> : null}
              <RunDetail run={run} />
              {run.can_retry ? (
                <Button size="sm" variant="secondary" busy={busy === run.run_id} onClick={() => void retry(run.run_id)}>
                  Retry
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function RunBadge({ run }: { run: Run }) {
  if (run.status === 'pending' || run.status === 'running') return <Badge tone="info">{run.status === 'pending' ? 'Waiting' : 'Loading'}</Badge>;
  if (run.result === 'failed' || run.status === 'failed') return <Badge tone="danger">Failed</Badge>;
  if (run.result === 'unchanged') return <Badge tone="neutral">Unchanged</Badge>;
  return <Badge tone="success">Loaded</Badge>;
}

function RunDetail({ run }: { run: Run }) {
  if (run.result === 'failed' || run.status === 'failed') {
    return (
      <div className="fs-small" role="note">
        Failed at <strong>{run.failed_step ?? 'an unknown step'}</strong>: {run.reason ?? 'no reason given'}
      </div>
    );
  }
  if (run.result === 'loaded') {
    const empty = run.empty_sections ?? [];
    return (
      <div className="fs-small fs-muted">
        {run.counts.chunks ?? 0} passages written
        {run.counts.removed ? `, ${run.counts.removed} old removed` : ''}
        {empty.length ? `; sections with no text: ${empty.join(', ')}` : ''}
      </div>
    );
  }
  if (run.result === 'unchanged') return <div className="fs-small fs-muted">Same file as before; nothing to do.</div>;
  return null;
}
