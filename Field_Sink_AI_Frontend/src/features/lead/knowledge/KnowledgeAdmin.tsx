import { useCallback, useMemo, useState } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Empty, ErrorState, Loading, PageHeader, SearchInput, StatTile, StatusPill, Table, Tabs, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { formatDateTime, humanize, relativeTime } from '../../../lib/format';
import { allPages } from '../shared/data';
import { LearnedCases } from './LearnedCases';
import { PendingFixes } from './PendingFixes';
import { UploadDocument } from './UploadDocument';

type S = components['schemas'];
type Tab = 'documents' | 'retrieval' | 'learning';

async function loadKnowledge() {
  const q = (cursor?: string) => ({ limit: 100, ...(cursor ? { cursor } : {}) });
  const [docs, logs, report] = await Promise.all([
    allPages((c) => api.GET('/kb/documents', { params: { query: q(c) } }).then(unwrap)),
    allPages((c) => api.GET('/kb/retrieval-logs', { params: { query: q(c) } }).then(unwrap), 3),
    api.GET('/learning/report').then(unwrap),
  ]);
  return { docs, logs, report };
}

/**
 * Knowledge base admin under Service Lead (FSA-342 KB admin, FSA-650 retrieval logs, FSA-588 learning report).
 * API: GET /kb/documents, GET /kb/retrieval-logs, GET /learning/report, POST /kb/uploads.
 * Proposed KB entries are approved in the Approvals queue (kind kb_entry).
 */
export default function KnowledgeAdmin() {
  const load = useCallback(() => loadKnowledge(), []);
  const data = useApi(load);
  const [tab, setTab] = useState<Tab>('documents');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');

  const docs = useMemo(() => (data.status === 'ready' ? data.data.docs : []), [data]);
  const types = useMemo(() => [...new Set(docs.map((d) => d.doc_type))], [docs]);

  if (data.status === 'loading') return <Loading label="Loading the knowledge base…" />;
  if (data.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not load the knowledge base" detail={data.error} onRetry={data.reload} />
      </div>
    );

  const { logs, report } = data.data;
  const ql = query.trim().toLowerCase();
  const docRows = docs.filter((d) => (type === 'all' || d.doc_type === type) && (!ql || [d.doc_id, d.title, d.product_id].some((v) => v?.toLowerCase().includes(ql))));
  const logRows = logs.filter((l) => !ql || l.query.toLowerCase().includes(ql));
  const zeroHits = logs.filter((l) => l.hits === 0).length;

  const docColumns: Column<S['KbDocument']>[] = [
    {
      key: 'title',
      header: 'Document',
      render: (d) => (
        <div>
          <strong style={{ color: 'var(--ink)' }}>{d.title}</strong>
          <div className="fs-muted fs-small fs-mono">{d.doc_id}</div>
        </div>
      ),
      sortValue: (d) => d.title,
    },
    { key: 'type', header: 'Type', render: (d) => <Badge tone={d.doc_type === 'sop' ? 'warning' : 'info'}>{humanize(d.doc_type)}</Badge>, sortValue: (d) => d.doc_type },
    { key: 'product', header: 'Product', render: (d) => (d.product_id ? <code>{d.product_id}</code> : '—'), sortValue: (d) => d.product_id ?? '' },
    { key: 'version', header: 'Version', render: (d) => d.version ?? '—', sortValue: (d) => d.version ?? '' },
    { key: 'status', header: 'Status', render: (d) => <StatusPill status={d.status} />, sortValue: (d) => d.status },
  ];
  const logColumns: Column<S['RetrievalLog']>[] = [
    { key: 'query', header: 'Query', render: (l) => <span>{l.query}</span>, sortValue: (l) => l.query },
    { key: 'tier', header: 'Path', render: (l) => (l.tier ? <Badge tone={l.tier === 'fast_path' ? 'success' : 'info'}>{humanize(l.tier)}</Badge> : '—'), sortValue: (l) => l.tier ?? '' },
    { key: 'hits', header: 'Hits', align: 'right', render: (l) => (l.hits === 0 ? <Badge tone="danger">0</Badge> : (l.hits ?? '—')), sortValue: (l) => l.hits ?? -1 },
    { key: 'latency', header: 'Latency', align: 'right', render: (l) => (l.latency_ms != null ? `${l.latency_ms} ms` : '—'), sortValue: (l) => l.latency_ms ?? -1 },
    { key: 'at', header: 'When', render: (l) => <span title={formatDateTime(l.at)}>{relativeTime(l.at)}</span>, sortValue: (l) => l.at },
  ];
  const counts = Object.entries(report.counts ?? {});

  return (
    <div className="fs-page">
      <PageHeader
        eyebrow="Knowledge"
        title="Knowledge base"
        description="Documents the AI answers from, what people searched for, and what the learning loop has collected."
        actions={
          <Button variant="secondary" icon="refresh" onClick={data.reload}>
            Refresh
          </Button>
        }
      />

      <div className="fs-grid-4">
        <StatTile label="Documents" value={docs.length} icon="book" foot={`${types.length} types`} onClick={() => setTab('documents')} />
        <StatTile label="Searches logged" value={logs.length} icon="search" tone="info" foot="Most recent pages" onClick={() => setTab('retrieval')} />
        <StatTile label="Searches with no hits" value={zeroHits} icon="alert" tone={zeroHits ? 'warning' : 'success'} foot="Content gaps to review" onClick={() => setTab('retrieval')} />
        <StatTile label="Learning records" value={counts.reduce((n, [, v]) => n + v, 0)} icon="repeat" tone="violet" foot={report.generated_at ? `Report ${relativeTime(report.generated_at)}` : 'Report'} onClick={() => setTab('learning')} />
      </div>

      <div className="fs-card">
        <div className="fs-filters">
          <Tabs
            label="Section"
            value={tab}
            onChange={setTab}
            items={[
              { key: 'documents', label: 'Documents', count: docs.length },
              { key: 'retrieval', label: 'Retrieval logs', count: logs.length },
              { key: 'learning', label: 'Learning report' },
            ]}
          />
          <span style={{ flex: 1 }} />
          {tab === 'documents' ? (
            <select className="fs-select" aria-label="Document type" value={type} onChange={(e) => setType(e.target.value)} style={{ width: 160 }}>
              <option value="all">All types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {humanize(t)}
                </option>
              ))}
            </select>
          ) : null}
          {tab !== 'learning' ? <SearchInput value={query} onChange={setQuery} placeholder={tab === 'documents' ? 'Search documents' : 'Search queries'} label="Search" /> : null}
        </div>

        {tab === 'documents' ? (
          <Table caption="Documents" columns={docColumns} rows={docRows} rowKey={(d) => d.doc_id} empty={<Empty compact icon="book" message="No documents match." />} />
        ) : tab === 'retrieval' ? (
          <Table caption="Retrieval logs" columns={logColumns} rows={logRows} rowKey={(l) => l.log_id} empty={<Empty compact icon="search" message="No searches logged yet." />} />
        ) : (
          <div style={{ padding: 16 }}>
            {counts.length === 0 ? (
              <Empty compact icon="repeat" message="The learning report has no records yet." />
            ) : (
              <div className="fs-grid-4">
                {counts.map(([k, v]) => (
                  <StatTile key={k} label={humanize(k)} value={v} icon="repeat" tone="violet" />
                ))}
              </div>
            )}
            <p className="fs-hint" style={{ marginTop: 12 }}>
              Read-only report{report.generated_at ? `, generated ${formatDateTime(report.generated_at)}` : ''}. A learned fix joins the knowledge base after you approve it below.
            </p>
          </div>
        )}
      </div>

      <div className="fs-grid-2">
        <PendingFixes />
        <LearnedCases />
        <UploadDocument products={[...new Set(docs.map((d) => d.product_id ?? '').filter(Boolean))]} onDone={data.reload} />
      </div>
    </div>
  );
}
