import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, ConfirmDialog, Empty, ErrorState, Icon, KeyValues, Loading, Notice, PageHeader, PriorityBadge, StatusPill, Timeline, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { useNow } from '../../../hooks/useNow';
import { errorMessage, formatDateTime, formatHours, humanize, relativeTime } from '../../../lib/format';
import { canShowFinish, canShowStartVisit, isAwaitingSignoff, isDone } from '../../../lib/status';
import { SectionViewer } from '../../knowledge/SectionViewer';
import { loadJob, partInfo } from '../data';
import { SlaBadge } from '../SlaBadge';
import { OfferActions } from '../OfferActions';
import { ReasonDialog, type Reason } from '../ReasonDialog';
import { FixFailedDialog } from './FixFailedDialog';
import { eventLabel } from '../../shared/events';
import { fromBackend } from '../../shared/review';
import { SeenBefore } from '../../shared/SeenBefore';
import { TicketStory } from '../../shared/TicketStory';

type Citation = components['schemas']['Citation'];

/** Ticket detail with visit pack (FSA-202; artefact "Ticket detail / visit pack"). */
export default function JobDetail() {
  const { id = '' } = useParams();
  const load = useCallback(() => loadJob(id), [id]);
  const detail = useApi(load);
  const now = useNow();
  const toast = useToast();
  const [confirmStart, setConfirmStart] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Citation | null>(null);
  const [fixFailed, setFixFailed] = useState(false);
  const [handingBack, setHandingBack] = useState(false);
  const [holding, setHolding] = useState(false);
  const navigate = useNavigate();

  async function handBack(reason: Reason) {
    unwrap(await api.POST('/engineer/jobs/{id}/hand-back', { params: { path: { id } }, body: reason }));
    toast.success('Job handed back', 'It goes to another engineer and your service lead has been told.');
    navigate('/engineer');
  }

  async function hold(reason: Reason) {
    unwrap(await api.POST('/engineer/jobs/{id}/hold', { params: { path: { id } }, body: reason }));
    toast.success('Job on hold', 'Your service lead and the customer have been told.');
    setHolding(false);
    detail.reload();
  }

  async function resume() {
    unwrap(await api.POST('/engineer/jobs/{id}/resume', { params: { path: { id } } }));
    toast.success('Work continues', 'The job is active again.');
    detail.reload();
  }

  async function start() {
    setStarting(true);
    setStartError(null);
    try {
      unwrap(await api.POST('/engineer/jobs/{id}/start', { params: { path: { id } } }));
      setConfirmStart(false);
      toast.success('Visit started', 'The ticket is now in progress. Copilot and Finish job are available.');
      detail.reload();
    } catch (e) {
      setStartError(errorMessage(e, 'Could not start the visit'));
    } finally {
      setStarting(false);
    }
  }

  if (detail.status === 'loading') return <Loading label="Loading the visit pack…" />;
  if (detail.status === 'error')
    return (
      <div className="fs-page">
        <PageHeader back={{ to: '/engineer', label: 'My jobs' }} title="Job not available" />
        <ErrorState title="Could not load this job" detail={detail.error} onRetry={detail.reload} />
      </div>
    );

  const { data: d, stale, savedAt } = detail.data;
  const { wo, ticket, pack } = d;
  const priority = pack.priority ?? ticket?.priority;
  const safety = pack.procedure.filter((c) => c.doc_type === 'sop');
  const steps = pack.procedure.filter((c) => c.doc_type !== 'sop');
  const startable = canShowStartVisit(wo.status);
  const finishable = canShowFinish(wo.status);

  return (
    <div className="fs-page">
      <PageHeader
        back={{ to: '/engineer', label: 'My jobs' }}
        eyebrow={`Ticket ${wo.ticket_id} · Work order ${wo.wo_id}`}
        title={ticket?.summary ?? `Work order ${wo.wo_id}`}
        actions={
          <>
            <Link to={`/engineer/jobs/${wo.wo_id}/copilot`} className="fs-btn fs-btn-secondary">
              <Icon name="spark" size={17} /> Ask Copilot
            </Link>
            {wo.status === 'on_hold' ? (
              <Button icon="play" onClick={() => void resume()}>
                Resume job
              </Button>
            ) : null}
            {(startable || finishable) && !wo.offer_id ? (
              <Button variant="secondary" onClick={() => setHolding(true)}>
                Put on hold
              </Button>
            ) : null}
            {startable && !wo.offer_id ? (
              <Button variant="secondary" onClick={() => setHandingBack(true)}>
                Hand back
              </Button>
            ) : null}
            {startable ? (
              <Button icon="play" onClick={() => setConfirmStart(true)}>
                Start visit
              </Button>
            ) : null}
            {finishable ? (
              <Link to={`/engineer/jobs/${wo.wo_id}/finish`} className="fs-btn fs-btn-primary">
                <Icon name="checkCircle" size={17} /> Finish job
              </Link>
            ) : null}
          </>
        }
      />

      {stale ? (
        <Notice tone="warning" icon="wifiOff" title="Offline copy">
          Showing the visit pack saved on this device {savedAt ? relativeTime(new Date(savedAt).toISOString()) : ''}. Actions need a connection.
        </Notice>
      ) : null}
      {startError ? <Notice tone="danger" title="Could not start the visit">{startError}</Notice> : null}
      {isAwaitingSignoff(wo.status) ? (
        <Notice tone="warning" icon="clock" title="Waiting for customer sign-off">
          The job is finished and the customer was notified in the app. They review, rate and close the ticket; with no response in 48 hours it closes automatically with a flag.
          Settlement and closure are done by the system afterwards.
        </Notice>
      ) : null}

      <OfferActions wo={wo} onDone={detail.reload} />
      {holding ? <ReasonDialog kind="hold" title="Put this job on hold?" confirmLabel="Put on hold" onClose={() => setHolding(false)} onSend={hold} /> : null}
      {handingBack ? <ReasonDialog title="Hand back this job?" confirmLabel="Hand back" onClose={() => setHandingBack(false)} onSend={handBack} /> : null}

      <section className="fs-card fs-hero">
        <div className="fs-row fs-wrap" style={{ gap: 8, marginBottom: 14 }}>
          <StatusPill status={wo.status} />
          <PriorityBadge priority={priority} />
          <SlaBadge due={pack.sla_due_at} now={now} />
        </div>
        <KeyValues
          items={[
            { label: 'Scheduled visit', value: formatDateTime(wo.scheduled_at) },
            { label: 'Estimated time', value: formatHours(pack.est_hours ?? wo.est_hours) },
            { label: 'Asset', value: <span className="fs-mono">{ticket?.asset_id ?? '—'}</span> },
            { label: 'Fault code', value: <span className="fs-mono">{ticket?.fault_id ?? 'Not diagnosed'}</span> },
            { label: 'Reported', value: ticket ? relativeTime(ticket.created_at, now) : '—' },
          ]}
        />
      </section>

      <div className="fs-split">
        <div className="fs-stack" style={{ gap: 16 }}>
          <TicketStoryCard ticket={ticket} />
          <Card icon="spark" title="Likely fault" subtitle="From the triage diagnosis">
            {ticket?.fault_id ? (
              <div className="fs-stack-sm">
                <div className="fs-row">
                  <Badge tone="brand">Fault {ticket.fault_id}</Badge>
                </div>
                <p className="fs-muted fs-small" style={{ margin: 0 }}>
                  The fault code comes from the ticket. The diagnosis text, evidence and confidence are not part of the visit-pack API yet, so they are not shown here rather than
                  guessed. Ask Copilot for the cited procedure.
                </p>
              </div>
            ) : (
              <Empty compact icon="spark" title="No diagnosis yet" message="Triage has not attached a fault code to this ticket. Use Copilot with the customer's description to find the procedure." />
            )}
          </Card>

          {safety.length ? (
            <Card icon="shield" title="Safety first" subtitle="Official procedure, shown exactly as written">
              <div className="fs-stack-sm">
                {safety.map((c) => (
                  <div key={c.chunk_id} className="fs-safety">
                    <div className="fs-row-between">
                      <strong className="fs-h3">{c.title ?? c.doc_id}</strong>
                      <button type="button" className="fs-cite" onClick={() => setViewing(c)}>
                        <Icon name="book" size={13} />
                        <span className="fs-cite-text">§{c.section_ref}</span>
                      </button>
                    </div>
                    {c.quote ? <p className="fs-small" style={{ margin: '6px 0 0' }}>{c.quote}</p> : null}
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          <Card icon="book" title="Procedure" subtitle="Visit pack steps with their source section">
            {steps.length === 0 ? (
              <Empty compact icon="book" title="No procedure found" message="The knowledge base returned no procedure for this fault. Ask Copilot, or escalate if no reliable source exists." />
            ) : (
              <ol className="fs-procedure">
                {steps.map((c) => (
                  <li key={c.chunk_id}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="fs-row-between" style={{ alignItems: 'flex-start' }}>
                        <strong className="fs-h3">{c.title ?? c.doc_id}</strong>
                        <button type="button" className="fs-cite" onClick={() => setViewing(c)} aria-label={`Open ${c.title ?? c.doc_id} section ${c.section_ref}`}>
                          <Icon name="book" size={13} />
                          <span className="fs-cite-text">
                            {humanize(c.doc_type)} §{c.section_ref}
                          </span>
                        </button>
                      </div>
                      {c.quote ? <p className="fs-small fs-muted" style={{ margin: '6px 0 0' }}>{c.quote}</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <div className="fs-grid-2">
            <Card icon="box" title="Parts & spares" subtitle="Checked against depot stock">
              {pack.parts.length === 0 ? (
                <Empty compact icon="box" message="No parts listed for this visit." />
              ) : (
                <ul className="fs-list">
                  {pack.parts.map((p, i) => {
                    const info = partInfo(p);
                    return (
                      <li key={i}>
                        <span style={{ minWidth: 0 }}>
                          <span className="fs-strong">{info.name}</span>
                          {info.code ? <span className="fs-mono fs-muted" style={{ display: 'block' }}>{info.code}</span> : null}
                        </span>
                        <span className="fs-row" style={{ gap: 6 }}>
                          {info.qty != null ? <Badge>× {info.qty}</Badge> : null}
                          {info.stock != null ? <Badge tone={info.stock > 0 ? 'success' : 'danger'}>{info.stock > 0 ? `${info.stock} in stock` : 'Out of stock'}</Badge> : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
            <Card icon="tool" title="Tools to bring">
              {pack.tools.length === 0 ? (
                <Empty compact icon="tool" message="No special tools needed." />
              ) : (
                <ul className="fs-list">
                  {pack.tools.map((t) => (
                    <li key={t}>
                      <span className="fs-row">
                        <Icon name="check" size={15} style={{ color: 'var(--brand)' }} /> {t}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <SeenBefore ticketId={wo.ticket_id} />
        </div>

        <div className="fs-stack fs-sticky" style={{ gap: 16 }}>
          <Card title="Next step">
            <div className="fs-stack">
              {startable ? (
                <>
                  <p className="fs-muted fs-small" style={{ margin: 0 }}>Arrived on site? Start the visit to move the ticket to in progress.</p>
                  <Button icon="play" onClick={() => setConfirmStart(true)}>
                    Start visit
                  </Button>
                </>
              ) : finishable ? (
                <>
                  <p className="fs-muted fs-small" style={{ margin: 0 }}>When the work is done, write rough notes. AI turns them into a visit log for you to review.</p>
                  <Link to={`/engineer/jobs/${wo.wo_id}/finish`} className="fs-btn fs-btn-primary">
                    <Icon name="checkCircle" size={17} /> Finish job
                  </Link>
                  <Button variant="danger-outline" icon="thumbDown" onClick={() => setFixFailed(true)}>
                    Fix didn't work
                  </Button>
                </>
              ) : isAwaitingSignoff(wo.status) ? (
                <p className="fs-muted fs-small" style={{ margin: 0 }}>Nothing to do. The customer reviews and closes the ticket in their app, or it closes automatically after 48 hours.</p>
              ) : isDone(wo.status) ? (
                <p className="fs-muted fs-small" style={{ margin: 0 }}>This job is finished.</p>
              ) : (
                <p className="fs-muted fs-small" style={{ margin: 0 }}>No engineer action is available in the current state.</p>
              )}
              <Link to={`/engineer/jobs/${wo.wo_id}/copilot`} className="fs-btn fs-btn-subtle">
                <Icon name="spark" size={17} /> Ask Copilot about this job
              </Link>
            </div>
          </Card>

          <Card icon="pin" title="Customer & site">
            <Empty
              compact
              icon="pin"
              message="Site address, contact and contract response time are not in the engineer API yet (C1 WorkOrder/VisitPack have no site fields). They appear here once the contract adds them."
            />
          </Card>

          <ActivityCard ticketId={wo.ticket_id} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmStart}
        title="Start this visit?"
        description="The ticket moves to In progress and the customer sees that you have started."
        confirmLabel="Start visit"
        busy={starting}
        onConfirm={() => void start()}
        onCancel={() => setConfirmStart(false)}
      />
      <SectionViewer citation={viewing} onClose={() => setViewing(null)} />
      <FixFailedDialog woId={wo.wo_id} open={fixFailed} onClose={() => setFixFailed(false)} onDone={detail.reload} />
    </div>
  );
}

function TicketStoryCard({ ticket }: { ticket: components['schemas']['Ticket'] | null }) {
  const id = ticket?.ticket_id ?? '';
  const load = useCallback(async () => (id ? unwrap(await api.GET('/tickets/{id}/timeline', { params: { path: { id }, query: { limit: 100 } } })).items : []), [id]);
  const events = useApi(load);
  return <TicketStory ticket={ticket} events={events.status === 'ready' ? events.data : []} />;
}

function ActivityCard({ ticketId }: { ticketId: string }) {
  const load = useCallback(async () => unwrap(await api.GET('/tickets/{id}/timeline', { params: { path: { id: ticketId }, query: { limit: 50 } } })).items, [ticketId]);
  const events = useApi(load);
  return (
    <Card icon="history" title="Activity">
      {events.status === 'loading' ? (
        <Loading variant="inline" label="Loading activity…" />
      ) : events.status === 'error' ? (
        <p className="fs-muted fs-small">Activity is not available right now.</p>
      ) : events.data.length === 0 ? (
        <p className="fs-muted fs-small">No activity yet.</p>
      ) : (
        <Timeline
          items={[...events.data]
            .map(fromBackend)
            .reverse()
            .slice(0, 8)
            .map((e) => ({ id: e.event_id, title: eventLabel(e.type, e.payload), meta: formatDateTime(e.at), icon: 'check' }))}
        />
      )}
    </Card>
  );
}
