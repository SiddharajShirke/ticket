import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Button, ConfirmDialog, Notice, useToast } from '../../components';
import { errorMessage, formatDateTime } from '../../lib/format';
import { motionAllowed } from '../../lib/motion';
import type { WorkOrder } from './data';

const SWIPE = 90; // pixels a finger must travel

/**
 * Accept or decline a job that is offered to this engineer (the API marks it with `offer_id`).
 * On a phone the job can also be swiped: right accepts, left declines. Declining always asks first.
 * `children` is the job card that moves and leaves together with its buttons.
 */
export function OfferActions({ wo, onDone, children }: { wo: WorkOrder; onDone: () => void; children?: ReactNode }) {
  const toast = useToast();
  const [busy, setBusy] = useState<'accept' | 'reject' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [drag, setDrag] = useState(0);
  const from = useRef<number | null>(null);

  /** The offer is gone: fold the row away, then reload the list from the server. */
  const leave = () => {
    if (!motionAllowed()) return onDone();
    setLeaving(true);
    setTimeout(onDone, 280);
  };

  const expires = wo.offer_id ? wo.offer_expires_at : null;
  useEffect(() => {
    const wait = expires ? new Date(expires).getTime() - Date.now() : 0;
    if (wait <= 0 || wait > 2_000_000_000) return;
    const t = setTimeout(leave, wait);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per expiry time
  }, [expires]);

  if (!wo.offer_id) return <>{children}</>;
  const offer = { path: { id: wo.offer_id } };

  async function answer(kind: 'accept' | 'reject') {
    setBusy(kind);
    setError(null);
    try {
      if (kind === 'accept') unwrap(await api.POST('/engineer/offers/{id}/accept', { params: offer }));
      else unwrap(await api.POST('/engineer/offers/{id}/reject', { params: offer, body: { reason: 'Not available' } }));
      toast.success(kind === 'accept' ? 'Job accepted' : 'Offer declined');
      if (kind === 'accept') onDone();
      else leave();
    } catch (e) {
      setError(errorMessage(e, 'Could not send your answer'));
    } finally {
      setBusy(null);
      setAsking(false);
    }
  }

  const start = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !busy) from.current = e.clientX;
  };
  const move = (e: PointerEvent) => {
    if (from.current !== null) setDrag(e.clientX - from.current);
  };
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    if (drag > SWIPE) void answer('accept');
    else if (drag < -SWIPE) setAsking(true);
    setDrag(0);
  };

  return (
    <div className={`fs-collapsible ${leaving ? 'fs-collapsed' : ''}`}>
      <div className="fs-stack-sm">
        <div
          className="fs-swipe"
          data-swipe={drag > SWIPE / 2 ? 'accept' : drag < -SWIPE / 2 ? 'reject' : undefined}
          style={drag ? { transform: `translateX(${drag}px)` } : undefined}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={() => {
            from.current = null;
            setDrag(0);
          }}
        >
          {children}
        </div>
        <Notice tone="warning" icon="clock" title="This job is offered to you">
          {wo.offer_expires_at ? `Answer before ${formatDateTime(wo.offer_expires_at)}.` : 'Accept it or decline it.'}
        </Notice>
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
          <Button icon="check" busy={busy === 'accept'} disabled={busy !== null} onClick={() => void answer('accept')}>
            Accept job
          </Button>
          <Button variant="secondary" disabled={busy !== null} onClick={() => setAsking(true)}>
            Decline
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={asking}
        title="Are you sure?"
        description="This job will be offered to another engineer."
        confirmLabel="Decline job"
        tone="danger"
        busy={busy === 'reject'}
        onConfirm={() => void answer('reject')}
        onCancel={() => setAsking(false)}
      />
    </div>
  );
}
