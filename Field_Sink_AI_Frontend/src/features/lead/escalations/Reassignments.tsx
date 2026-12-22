import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Empty, ErrorState, Loading, Modal, Notice, Select, TextArea, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, formatDateTime, humanize } from '../../../lib/format';
import { allPages } from '../shared/data';

type Item = components['schemas']['Reassignment'];

const load = () => allPages((cursor) => api.GET('/lead/reassignments', { params: { query: { limit: 50, ...(cursor ? { cursor } : {}) } } }).then(unwrap));
const tone = (status: string) => (status === 'accepted' ? 'success' : status === 'pending' ? 'info' : 'warning');

/** The reason board: who was offered a job, why it came back, and why the next engineer was chosen. */
export function Reassignments() {
  const data = useApi(useCallback(() => load(), []));
  const [moving, setMoving] = useState<Item | null>(null);

  if (data.status === 'loading') return <Loading label="Loading reassignments…" />;
  if (data.status === 'error') return <ErrorState title="Could not load reassignments" detail={data.error} onRetry={data.reload} />;
  if (!data.data.length) return <Empty compact icon="checkCircle" title="No reassignments" message="No open job has been declined, missed or handed back." />;

  return (
    <div className="fs-stack" style={{ padding: 16, gap: 16 }}>
      {data.data.map((item) => (
        <section key={item.ticket_id} className="fs-stack-sm" aria-label={`Ticket ${item.ticket_id}`}>
          <div className="fs-row fs-wrap" style={{ gap: 8 }}>
            <Link className="fs-link" to={`/lead/tickets/${item.ticket_id}`}>
              {item.ticket_id}
            </Link>
            <span>{item.summary}</span>
            <Badge tone="info">{humanize(item.status)}</Badge>
            <span style={{ flex: 1 }} />
            <Button size="sm" variant="secondary" onClick={() => setMoving(item)}>
              Choose engineer
            </Button>
          </div>
          <ol className="fs-stack-sm">
            {item.offers.map((o) => (
              <li key={o.offer_id}>
                <strong>{o.engineer_name ?? o.engineer_id}</strong> <Badge tone={tone(o.status)}>{humanize(o.status)}</Badge>
                <span className="fs-muted fs-small"> {formatDateTime(o.ended_at ?? o.created_at)}</span>
                {o.reason ? (
                  <div>
                    Reason{o.category ? ` (${o.category})` : ''}: {o.reason}
                  </div>
                ) : null}
                {o.chosen_why ? <div className="fs-muted fs-small">Why chosen: {o.chosen_why}</div> : null}
              </li>
            ))}
          </ol>
        </section>
      ))}
      {moving ? (
        <ChooseEngineer
          item={moving}
          onClose={() => setMoving(null)}
          onDone={() => {
            setMoving(null);
            data.reload();
          }}
        />
      ) : null}
    </div>
  );
}

function ChooseEngineer({ item, onClose, onDone }: { item: Item; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const path = { id: item.ticket_id };
  const eligible = useApi(useCallback(async () => unwrap(await api.GET('/lead/tickets/{id}/engineers', { params: { path: { id: item.ticket_id } } })).items, [item.ticket_id]));
  const [engineer, setEngineer] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!engineer || !reason.trim()) return setError('Choose an engineer and say why.');
    setBusy(true);
    setError(null);
    try {
      unwrap(await api.POST('/lead/tickets/{id}/reassign', { params: { path }, body: { engineer_id: engineer, reason: reason.trim() } }));
      toast.success('Offer sent');
      onDone();
    } catch (e) {
      setError(errorMessage(e, 'Could not move the job'));
      setBusy(false);
    }
  }

  const list = eligible.status === 'ready' ? eligible.data : [];
  return (
    <Modal
      open
      onClose={onClose}
      title="Choose engineer"
      description={`Only certified, free engineers are listed for ticket ${item.ticket_id}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button busy={busy} onClick={() => void send()}>
            Send offer
          </Button>
        </>
      }
    >
      <Select
        label="Engineer"
        value={engineer}
        onChange={(e) => setEngineer(e.target.value)}
        options={[
          { value: '', label: eligible.status === 'ready' && !list.length ? 'Nobody is eligible' : 'Choose an engineer' },
          ...list.map((e) => ({ value: e.engineer_id, label: `${e.name ?? e.engineer_id} · ${e.open_jobs ?? 0} open jobs` })),
        ]}
      />
      <TextArea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} />
      {eligible.status === 'error' ? <Notice tone="danger">{eligible.error}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Modal>
  );
}
