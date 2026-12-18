import { useCallback } from 'react';
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { ApiProblem } from '../../api/auth';
import { unwrap } from '../../api/unwrap';
import { Badge, Drawer, Empty, ErrorState, Icon, KeyValues, Loading, Notice } from '../../components';
import { useApi } from '../../hooks/useApi';
import { humanize } from '../../lib/format';

type Citation = components['schemas']['Citation'];

/**
 * Opens the exact manual / SOP / bulletin section behind a citation chip (FSA-203, API FSA-163).
 * GET /kb/sections/{chunk_id} is ACL-checked by the backend: a 403/404 means the user may not see it,
 * and the UI then shows nothing of the section, not even its title.
 */
export function SectionViewer({ citation, onClose }: { citation: Citation | null; onClose: () => void }) {
  return (
    <Drawer open={!!citation} onClose={onClose} title={citation?.title ?? 'Source section'} subtitle={citation ? `${humanize(citation.doc_type)} · section ${citation.section_ref}` : undefined}>
      {citation ? <SectionBody chunkId={citation.chunk_id} /> : null}
    </Drawer>
  );
}

function SectionBody({ chunkId }: { chunkId: string }) {
  const load = useCallback(async () => {
    try {
      return { ok: true as const, chunk: unwrap(await api.GET('/kb/sections/{chunk_id}', { params: { path: { chunk_id: chunkId } } })) };
    } catch (e) {
      if (e instanceof ApiProblem && (e.status === 403 || e.status === 404)) return { ok: false as const };
      throw e;
    }
  }, [chunkId]);
  const r = useApi(load);
  if (r.status === 'loading') return <Loading variant="inline" label="Opening section…" />;
  if (r.status === 'error') return <ErrorState title="Could not open this section" detail={r.error} onRetry={r.reload} />;
  if (!r.data.ok) return <Empty icon="lock" title="Section not available" message="This section is not available to your account. Restricted bulletins are visible only to certified engineers." />;
  const c = r.data.chunk;
  const safety = c.doc_type === 'sop';
  return (
    <>
      <KeyValues
        items={[
          { label: 'Document', value: <span className="fs-mono">{c.doc_id}</span> },
          { label: 'Section', value: c.section_ref },
          { label: 'Type', value: <Badge tone={safety ? 'warning' : 'brand'}>{humanize(c.doc_type)}</Badge> },
          { label: 'Version', value: c.version ?? '—' },
        ]}
      />
      {safety ? (
        <Notice tone="warning" icon="shield" title="Safety procedure, shown exactly as written">
          Follow this procedure word for word. It is not summarised or rephrased by the AI.
        </Notice>
      ) : null}
      <blockquote className="fs-quote">{c.text}</blockquote>
      <p className="fs-hint">
        <Icon name="info" size={12} style={{ verticalAlign: '-2px' }} /> Chunk <span className="fs-mono">{c.chunk_id}</span>
      </p>
    </>
  );
}
