import { useCallback, useState } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Button, Modal, Notice, Select, TextArea } from '../../components';
import { useApi } from '../../hooks/useApi';
import { errorMessage, humanize } from '../../lib/format';

export interface Reason {
  category: string;
  reason: string;
}

/**
 * Why an engineer declines or hands back a job. The categories come from the server
 * (GET /engineer/decline-categories); the words are the engineer's own and the service lead reads them.
 */
export function ReasonDialog({
  title,
  confirmLabel,
  onClose,
  onSend,
  kind = 'decline',
}: {
  title: string;
  confirmLabel: string;
  /** decline: the job goes to another engineer. hold: the engineer keeps it and pauses it. */
  kind?: 'decline' | 'hold';
  onClose: () => void;
  onSend: (reason: Reason) => Promise<void>;
}) {
  const load = useCallback(
    async () =>
      unwrap(await (kind === 'hold' ? api.GET('/engineer/hold-categories') : api.GET('/engineer/decline-categories'))).categories,
    [kind],
  );
  const categories = useApi(load);
  const [category, setCategory] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setTouched(true);
    if (!category || !reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onSend({ category, reason: reason.trim() });
    } catch (e) {
      setError(errorMessage(e, 'Could not send your reason'));
      setBusy(false);
    }
  }

  const options = categories.status === 'ready' ? categories.data : [];
  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={
        kind === 'hold'
          ? 'The job stays with you. Your service lead sees the reason; the customer only sees that it is on hold.'
          : 'The job goes to another engineer. Your service lead sees the reason.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={kind === 'hold' ? 'primary' : 'danger'} busy={busy} onClick={() => void send()}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <Select
        label="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        options={[{ value: '', label: 'Choose a category' }, ...options.map((c) => ({ value: c, label: humanize(c) }))]}
      />
      <TextArea
        label="Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        rows={3}
        error={touched && (!category || !reason.trim()) ? 'Choose a category and say why.' : null}
      />
      {categories.status === 'error' ? <Notice tone="danger">{categories.error}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </Modal>
  );
}
