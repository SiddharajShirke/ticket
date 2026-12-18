import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { ApiProblem } from '../../../api/auth';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, ErrorState, FormField, IconButton, Loading, Notice, PageHeader, StatusPill, Stepper, TextArea, Timeline, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useOnline } from '../../../hooks/useOnline';
import { errorMessage, formatHours } from '../../../lib/format';
import { clearFinishDraft, loadFinishDraft, saveFinishDraft, type FinishDraft } from '../../../lib/offline/drafts';
import { enqueue } from '../../../lib/offline/outbox';
import { useRuntimeConfig } from '../../../hooks/useRuntimeConfig';
import { canShowFinish, isAwaitingSignoff, isDone, normalizeStatus } from '../../../lib/status';
import { UploadWidget, type UploadedFile } from '../../images/UploadWidget';
import { FixFailedDialog } from '../jobs/FixFailedDialog';
import { loadJob, partInfo } from '../data';

type DraftLog = components['schemas']['DraftLog'];
type Part = Record<string, unknown>;

const STEPS = [
  { key: 'notes', title: 'Work notes', hint: 'What you found and did' },
  { key: 'review', title: 'Review visit log', hint: 'Check and edit the AI draft' },
  { key: 'proof', title: 'After photo', hint: 'Photo of the finished repair' },
  { key: 'signoff', title: 'Finish job', hint: 'Notify the customer' },
];

/**
 * Finish job wizard (FSA-204; Finish graph FSA-191/192, sign-off FSA-331/332, after photo FSA-645, drafts FSA-661,
 * fix-failed FSA-648). Follows the Finish + Settle workflow:
 *   notes → AI drafts the visit log → engineer edits and CONFIRMS → after photo → request customer sign-off.
 * D-036 (no email, no OTP): Finish job calls POST /jobs/{id}/request-review. The backend sends the customer an in-app
 * notification (SSE) to review, rate and close the ticket, or report that the fix did not work. With no response in 48 h
 * the backend closes it with the flag "customer_response_missing". The work order is never closed from here.
 */
export default function FinishWizard() {
  const { id = '' } = useParams();
  const load = useCallback(() => loadJob(id), [id]);
  const job = useApi(load);
  const online = useOnline();
  // Offline queueing follows the runtime flag flags.offline_sync (C5). Local drafts are always kept (crash safety).
  const offlineSync = useRuntimeConfig().flags.offline_sync === true;
  const toast = useToast();

  const [restored] = useState<FinishDraft | null>(() => loadFinishDraft(id));
  const [step, setStep] = useState<number>(restored?.step ?? 0);
  const [notes, setNotes] = useState(restored?.notes ?? '');
  const [log, setLog] = useState<DraftLog | null>((restored?.log as DraftLog | undefined) ?? null);
  const [reviewed, setReviewed] = useState(false);
  const [confirmed, setConfirmed] = useState(!!restored?.logConfirmed);
  const [requested, setRequested] = useState(!!restored?.signoffRequested);
  const [expiresIn, setExpiresIn] = useState<number | null>(null);
  const [beforePhotos, setBeforePhotos] = useState<UploadedFile[]>([]);
  const [after, setAfter] = useState<UploadedFile[]>([]);
  const [serial, setSerial] = useState('');
  const [matched, setMatched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);
  const [fixFailed, setFixFailed] = useState(false);
  const [touched, setTouched] = useState(false);

  // Crash-safe local draft on every change (FSA-661).
  useEffect(() => {
    if (requested) return;
    saveFinishDraft(id, { step, notes, log, logConfirmed: confirmed, signoffRequested: requested, afterUploadId: after[0]?.upload_id ?? null });
  }, [id, step, notes, log, confirmed, requested, after]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof ApiProblem && e.status === 409 ? (e.detail ?? e.title) : errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const generate = () => {
    setTouched(true);
    if (!notes.trim()) return;
    if (!online) {
      if (!offlineSync) return;
      enqueue('job.notes', { wo_id: id, text: notes.trim(), upload_ids: beforePhotos.map((p) => p.upload_id) }, `Notes for ${id}`);
      setQueued(true);
      toast.info('Notes saved on this device', 'They sync automatically when you are back online. The AI draft needs a connection.');
      return;
    }
    void run(async () => {
      unwrap(await api.POST('/jobs/{id}/notes', { params: { path: { id } }, body: { text: notes.trim(), ...(beforePhotos.length ? { upload_ids: beforePhotos.map((p) => p.upload_id) } : {}) } }));
      setLog(unwrap(await api.POST('/jobs/{id}/draft-log', { params: { path: { id } } })));
      setReviewed(false);
      setConfirmed(false);
      setStep(1);
    });
  };

  const confirmLog = () =>
    void run(async () => {
      if (!log) return;
      setLog(unwrap(await api.POST('/jobs/{id}/confirm-log', { params: { path: { id } }, body: log })));
      setConfirmed(true);
      toast.success('Visit log confirmed', 'Saved to the work order.');
      setStep(2);
    });

  const checkAsset = () =>
    void run(async () => {
      unwrap(await api.POST('/jobs/{id}/verify-asset', { params: { path: { id } }, body: { code: serial.trim() } }));
      setMatched(true);
      toast.success('Machine confirmed', 'The code matches this ticket.');
    });

  const requestSignoff = () =>
    void run(async () => {
      const r = unwrap(await api.POST('/jobs/{id}/request-review', { params: { path: { id } } }));
      setExpiresIn(r.deadline_at ? Math.max(0, (Date.parse(r.deadline_at) - Date.now()) / 1000) : null);
      setRequested(true);
      clearFinishDraft(id);
      toast.success('Job finished', 'The customer has been notified in the app to review and close the ticket.');
      job.reload();
    });

  if (job.status === 'loading') return <Loading label="Opening the close-out…" />;
  if (job.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not open this job" detail={job.error} onRetry={job.reload} />
      </div>
    );

  const { wo, ticket } = job.data.data;
  const waiting = requested || isAwaitingSignoff(wo.status);
  const finished = isDone(wo.status);
  const current = waiting || finished ? 3 : step;
  const notStarted = !canShowFinish(wo.status) && !waiting && !finished;

  return (
    <div className="fs-page" style={{ maxWidth: 1100 }}>
      <PageHeader
        back={{ to: `/engineer/jobs/${wo.wo_id}`, label: 'Back to job' }}
        eyebrow={`Close-out · ${wo.wo_id}`}
        title="Finish job"
        description={ticket?.summary}
        actions={
          <>
            <StatusPill status={wo.status} />
            {canShowFinish(wo.status) && !waiting ? (
              <Button variant="danger-outline" size="sm" icon="thumbDown" onClick={() => setFixFailed(true)}>
                Fix didn't work
              </Button>
            ) : null}
          </>
        }
      />

      <div className="fs-card fs-card-pad">
        <Stepper steps={STEPS} current={current} label="Finish job progress" />
      </div>
      <p className="sr-only" aria-live="polite">{`Step ${current + 1} of ${STEPS.length}`}</p>

      {restored && !waiting && (restored.notes || restored.log) ? (
        <Notice tone="info" icon="history" title="Draft restored">
          Your unfinished close-out for this job was saved on this device and has been restored.
        </Notice>
      ) : null}
      {error ? <Notice tone="danger" title="That did not work">{error}</Notice> : null}

      {notStarted ? (
        <Card>
          <div className="fs-stack">
            <Notice tone="warning" title="Start the visit first">
              Finish job is available once the visit is in progress. Current status: <strong>{normalizeStatus(wo.status).replace(/_/g, ' ')}</strong>.
            </Notice>
            <div>
              <Link to={`/engineer/jobs/${wo.wo_id}`} className="fs-btn fs-btn-primary">
                Go to job
              </Link>
            </div>
          </div>
        </Card>
      ) : waiting || finished ? (
        <SignoffStatus woId={wo.wo_id} ticketId={wo.ticket_id} status={wo.status} expiresIn={expiresIn} onRefresh={job.reload} justRequested={requested} />
      ) : step === 0 ? (
        <Card
          icon="edit"
          title="Record the work performed"
          subtitle="Rough notes are fine. AI structures them into a visit log that you review before anything is saved as final."
          footer={
            <>
              <span className="fs-muted fs-small" style={{ marginRight: 'auto' }}>
                {online
                  ? 'Draft saved on this device as you type.'
                  : offlineSync
                    ? 'Offline: notes will be queued and synced.'
                    : 'Offline: your notes are kept on this device. Offline sync is turned off, so continue when you are back online.'}
              </span>
              <Button busy={busy} iconRight="arrowRight" disabled={!notes.trim() || (!online && !offlineSync)} onClick={generate}>
                {online ? 'Generate visit log' : 'Save notes offline'}
              </Button>
            </>
          }
        >
          <div className="fs-stack">
            <TextArea
              label="What did you do on site?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={8}
              placeholder={'e.g. Bearing noise confirmed at 1400 rpm. Replaced bearing set P200-BRG-SET, re-aligned coupling, ran 20 min under load, vibration back to normal. 2.5 h.'}
              hint="Include the fault you found, checks, parts used, the corrective action, the result and the time spent."
              error={touched && !notes.trim() ? 'Write a few words about the work before generating the log.' : null}
            />
            <details>
              <summary className="fs-link fs-small" style={{ cursor: 'pointer' }}>
                Add photos taken during the work (optional)
              </summary>
              <div style={{ marginTop: 12 }}>
                <UploadWidget kind="before" ticketId={wo.ticket_id} onChange={setBeforePhotos} />
              </div>
            </details>
            {queued ? (
              <Notice tone="warning" icon="sync" title="Notes queued for sync">
                They are stored on this device and will be sent when you reconnect. Then generate the visit log.
              </Notice>
            ) : null}
          </div>
        </Card>
      ) : step === 1 && log ? (
        <ReviewStep
          log={log}
          setLog={setLog}
          reviewed={reviewed}
          setReviewed={setReviewed}
          busy={busy}
          onBack={() => setStep(0)}
          onConfirm={confirmLog}
          onRegenerate={generate}
          confirmed={confirmed}
        />
      ) : step === 2 ? (
        <Card
          icon="camera"
          title="After photo and asset check"
          subtitle="Take a photo of the finished repair with the asset label visible."
          footer={
            <>
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button iconRight="arrowRight" onClick={() => setStep(3)}>
                Continue to sign-off
              </Button>
            </>
          }
        >
          <div className="fs-grid-2" style={{ alignItems: 'start' }}>
            <UploadWidget kind="after" ticketId={wo.ticket_id} cameraOnly multiple={false} onChange={setAfter} />
            <div className="fs-stack">
              <FormField
                label="Asset QR code or serial number"
                value={serial}
                onChange={(e) => {
                  setSerial(e.target.value);
                  setMatched(false);
                }}
                placeholder="Scan or type the code on the asset label"
              />
              <div>
                <Button variant="secondary" icon="check" busy={busy} disabled={!serial.trim() || matched} onClick={checkAsset}>
                  {matched ? 'Machine confirmed' : 'Check code'}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ) : (
        <Card
          icon="bell"
          title="Finish job"
          subtitle="Your confirmed visit log is ready. Finishing the job notifies the customer in the app to review, rate and close the ticket."
          footer={
            <>
              <Button variant="ghost" onClick={() => setStep(2)} disabled={busy}>
                Back
              </Button>
              <Button busy={busy} icon="send" onClick={requestSignoff} disabled={!confirmed || !online}>
                Finish job
              </Button>
            </>
          }
        >
          <div className="fs-grid-2" style={{ alignItems: 'start' }}>
            <div className="fs-stack">
              <h3 className="fs-h3">What happens next</h3>
              <Timeline
                items={[
                  { id: '1', icon: 'check', title: 'Visit log confirmed', meta: 'Saved to the work order' },
                  { id: '2', icon: 'bell', title: 'Customer gets an in-app notification', meta: 'Live in the customer app, no email or code' },
                  { id: '3', icon: 'star', title: 'Customer reviews, rates and closes the ticket', meta: 'Or they tap "Fix didn\'t work"' },
                  { id: '4', icon: 'clock', title: 'No response in 48 hours', meta: 'Closed automatically and flagged "customer response missing"' },
                ]}
              />
            </div>
            <div className="fs-stack">
              <Notice tone="info" icon="user" title="The customer closes the ticket">
                You do not close the job. The customer reviews and closes it in their app, and the Service Lead sees their rating and review.
              </Notice>
              {log ? (
                <div className="fs-card fs-card-pad" style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
                  <div className="fs-row-between">
                    <strong className="fs-h3">Confirmed visit log</strong>
                    <Badge tone="success">Confirmed</Badge>
                  </div>
                  <p className="fs-pre fs-small" style={{ marginTop: 8 }}>{log.summary}</p>
                  <p className="fs-muted fs-small" style={{ margin: '8px 0 0' }}>
                    {formatHours(log.hours)} · {log.parts_used?.length ?? 0} part(s) · after photo {after.length ? 'attached' : 'not attached'}
                  </p>
                </div>
              ) : null}
              {!confirmed ? <Notice tone="danger">Confirm the visit log before requesting sign-off.</Notice> : null}
            </div>
          </div>
        </Card>
      )}

      <p className="fs-hint">Submitting the visit log does not close the work order. The customer reviews and closes it in the app, or it closes automatically after 48 hours with the flag "customer response missing".</p>
      <FixFailedDialog woId={wo.wo_id} open={fixFailed} onClose={() => setFixFailed(false)} onDone={job.reload} />
    </div>
  );
}

function ReviewStep({
  log,
  setLog,
  reviewed,
  setReviewed,
  busy,
  onBack,
  onConfirm,
  onRegenerate,
  confirmed,
}: {
  log: DraftLog;
  setLog: (l: DraftLog) => void;
  reviewed: boolean;
  setReviewed: (b: boolean) => void;
  busy: boolean;
  onBack: () => void;
  onConfirm: () => void;
  onRegenerate: () => void;
  confirmed: boolean;
}) {
  const parts = (log.parts_used ?? []) as Part[];
  const setParts = (p: Part[]) => setLog({ ...log, parts_used: p as never[] });
  return (
    <Card
      icon="spark"
      title="Review the AI visit log"
      subtitle="AI drafted this from your notes. Correct anything that is wrong. Nothing is final until you confirm."
      actions={
        <Button variant="ghost" size="sm" icon="refresh" onClick={onRegenerate} disabled={busy}>
          Regenerate
        </Button>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onBack} disabled={busy}>
            Back to notes
          </Button>
          <Button busy={busy} disabled={!log.summary.trim() || !reviewed} icon="check" onClick={onConfirm}>
            {confirmed ? 'Confirm again' : 'Confirm visit log'}
          </Button>
        </>
      }
    >
      <div className="fs-stack">
        <Notice tone="info" icon="spark">
          AI-proposed text. Check the cause, parts and hours against what you actually did.
        </Notice>
        <TextArea label="Work summary" value={log.summary} onChange={(e) => setLog({ ...log, summary: e.target.value })} rows={6} error={!log.summary.trim() ? 'A summary is required.' : null} />
        <FormField
          label="Root cause"
          value={log.root_cause ?? ''}
          onChange={(e) => setLog({ ...log, root_cause: e.target.value })}
          placeholder="What caused the fault?"
          hint="With a cause and the customer's confirmation, this repair helps the next engineer."
        />
        <div className="fs-grid-2">
          <FormField label="Hours worked" type="number" min={0} step={0.25} value={log.hours ?? ''} onChange={(e) => setLog({ ...log, hours: e.target.value === '' ? undefined : Number(e.target.value) })} />
          <FormField label="Confirmed root cause (code)" value={log.root_cause_id ?? ''} onChange={(e) => setLog({ ...log, root_cause_id: e.target.value || null })} placeholder="e.g. rc-02" />
        </div>
        <div className="fs-stack-sm">
          <div className="fs-row-between">
            <span className="fs-label">Parts used</span>
            <Button variant="ghost" size="sm" icon="plus" onClick={() => setParts([...parts, { name: '', qty: 1 }])}>
              Add part
            </Button>
          </div>
          {parts.length === 0 ? (
            <p className="fs-hint">No parts recorded.</p>
          ) : (
            parts.map((p, i) => {
              const info = partInfo(p);
              return (
                <div key={i} className="fs-row" style={{ alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <FormField label={`Part ${i + 1}`} value={String(p.name ?? info.name ?? '')} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  </div>
                  <div style={{ width: 90 }}>
                    <FormField label="Qty" type="number" min={0} value={String(info.qty ?? '')} onChange={(e) => setParts(parts.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} />
                  </div>
                  <IconButton icon="x" label={`Remove part ${i + 1}`} onClick={() => setParts(parts.filter((_, j) => j !== i))} />
                </div>
              );
            })
          )}
        </div>
        <label className="fs-check">
          <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
          <span>I have reviewed this visit log and it matches the work I did.</span>
        </label>
      </div>
    </Card>
  );
}

/** Live status after the sign-off request. Polls the engineer's job list; the backend moves the state. */
function SignoffStatus({ woId, ticketId, status, expiresIn, onRefresh, justRequested }: { woId: string; ticketId: string; status: string; expiresIn: number | null; onRefresh: () => void; justRequested: boolean }) {
  useEffect(() => {
    if (isDone(status)) return;
    const t = setInterval(onRefresh, 15_000);
    return () => clearInterval(t);
  }, [status, onRefresh]);
  const done = isDone(status);
  return (
    <Card icon={done ? 'checkCircle' : 'clock'} title={done ? 'Ticket closed' : "Waiting for the customer's review"} subtitle={`Ticket ${ticketId} · ${woId}`}>
      <div className="fs-grid-2" style={{ alignItems: 'start' }}>
        <Timeline
          items={[
            { id: '1', icon: 'check', title: 'Visit log confirmed', meta: 'Saved to the work order', tone: 'green' },
            { id: '2', icon: 'bell', title: 'Job finished, customer notified', meta: justRequested && expiresIn ? `Auto-closes in about ${Math.round(expiresIn / 3600)} h if the customer does not respond` : 'In-app notification sent to the customer', tone: 'green' },
            done
              ? { id: '3', icon: 'checkCircle', title: 'Ticket closed', meta: 'By the customer, or automatically after 48 hours', tone: 'green' }
              : { id: '3', icon: 'clock', title: 'Customer review pending', meta: 'The customer reviews, rates and closes the ticket, or taps "Fix didn\'t work"', tone: 'amber' },
          ]}
        />
        <div className="fs-stack">
          {done ? (
            <Notice tone="success" title="All done">The ticket is closed. The Service Lead can see the customer's review, or the "customer response missing" flag.</Notice>
          ) : (
            <>
              <Notice tone="info" icon="refresh" title="This page updates by itself">
                Status is refreshed every 15 seconds. You can leave this page; you will be notified.
              </Notice>
              <Notice tone="neutral" title="Customer not available?">
                You do not need to do anything. If the customer does not respond within 48 hours, the system closes the ticket automatically and flags it
                &ldquo;customer response missing&rdquo; for the Service Lead.
              </Notice>
            </>
          )}
          <div className="fs-row fs-wrap">
            <Link to="/engineer" className="fs-btn fs-btn-secondary">
              Back to My jobs
            </Link>
            <Button variant="ghost" icon="refresh" onClick={onRefresh}>
              Refresh status
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
