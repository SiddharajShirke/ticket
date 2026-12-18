import { useState } from 'react';
import { api } from '../../../api/client';
import { unwrap } from '../../../api/unwrap';
import { Modal, Button, Notice, TextArea, useToast } from '../../../components';
import { errorMessage } from '../../../lib/format';

/**
 * "Fix did not work" form (FSA-648). Fields map one to one to C1 FixFailed: reason (required), actual_fix (optional).
 * POST /jobs/{id}/fix-failed. The ticket stays open and the lead is notified by the backend (FSA-622).
 */
export function FixFailedDialog({ woId, open, onClose, onDone }: { woId: string; open: boolean; onClose: () => void; onDone?: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [actual, setActual] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  async function submit() {
    setTouched(true);
    if (!reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      unwrap(await api.POST('/jobs/{id}/fix-failed', { params: { path: { id: woId } }, body: { reason: reason.trim(), ...(actual.trim() ? { actual_fix: actual.trim() } : {}) } }));
      toast.success('Failure recorded', 'The ticket stays open and your service lead has been notified.');
      setReason('');
      setActual('');
      setTouched(false);
      onDone?.();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="The fix did not work"
      description="Record what happened so the job stays open and the knowledge base learns from it."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" busy={busy} onClick={() => void submit()}>
            Record failed fix
          </Button>
        </>
      }
    >
      <TextArea label="What went wrong? (required)" value={reason} onChange={(e) => setReason(e.target.value)} error={touched && !reason.trim() ? 'Describe why the fix did not work.' : null} placeholder="e.g. Fault returned after 10 minutes under load; vibration still above limit." rows={4} />
      <TextArea label="What actually fixed it, if anything (optional)" value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Leave empty if the fault is still present." rows={3} />
      <Notice tone="info">The work order is not closed. Settlement waits until the fault is really fixed and the customer signs off.</Notice>
      {error ? <Notice tone="danger" title="Could not record the failure">{error}</Notice> : null}
    </Modal>
  );
}
