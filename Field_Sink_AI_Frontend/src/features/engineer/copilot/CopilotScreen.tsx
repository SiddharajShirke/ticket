import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { streamUntilDone, type SseMessage } from '../../../api/sse';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Card, Empty, ErrorState, Icon, IconButton, Loading, Notice, PriorityBadge, StatusPill, useToast } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, humanize } from '../../../lib/format';
import { SectionViewer } from '../../knowledge/SectionViewer';
import { UploadWidget, type UploadedFile } from '../../images/UploadWidget';
import { loadJob } from '../data';

type Citation = components['schemas']['Citation'];
type CopilotMessage = components['schemas']['CopilotMessage'];

type CopilotAction = components['schemas']['CopilotAction'];

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations: Citation[];
  streaming?: boolean;
  safety?: boolean;
  tier?: CopilotMessage['tier'];
  actions?: CopilotAction[];
  error?: string;
  photos?: UploadedFile[];
}

// where the answer came from, in the engineer's words (K9)
const TIER_LABEL: Record<string, string> = {
  tier1: 'Proven fix: same model and fault',
  tier2: 'Proven fix: a very similar problem',
  tier3: 'From the manuals',
  facts_only: 'From the job records',
};

const PROMPTS = ['What is the procedure for this fault?', 'Which safety steps apply before I open the panel?', 'Which parts and tools do I need?', 'The error came back after the fix. What next?'];

/** Uniquely key citations by chunk id, keeping first-seen order (the [S#] numbering). */
function mergeCitations(a: Citation[], b: Citation[]) {
  const out = [...a];
  for (const c of b) if (!out.some((x) => x.chunk_id === c.chunk_id)) out.push(c);
  return out;
}

/**
 * Engineer Copilot (FSA-203; API FSA-185 POST /copilot/sessions, POST …/messages, GET …/stream).
 * - Only citations the API sends are shown; the API filters restricted documents for uncertified engineers
 *   (ACL at retrieval + output guard). The section viewer re-checks access on every open.
 * - An answer without citations is marked "No reliable source" and never presented as verified.
 * - Proposed actions are never executed by the UI: the engineer uses the normal buttons (Start visit, Finish job).
 */
export default function CopilotScreen() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const loadContext = useCallback(() => loadJob(id), [id]);
  const ctx = useApi(loadContext);
  const [session, setSession] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState<UploadedFile[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const [viewing, setViewing] = useState<Citation | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  const openSession = useCallback(async () => {
    setSessionError(null);
    try {
      const s = unwrap(await api.POST('/copilot/sessions', { body: { wo_id: id } }));
      setSession(s.session_id);
    } catch (e) {
      setSessionError(errorMessage(e, 'Could not start Copilot'));
    }
  }, [id]);

  useEffect(() => {
    void openSession();
    return () => abort.current?.abort();
  }, [openSession]);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const patchLast = (fn: (m: Msg) => Msg) => setMessages((xs) => xs.map((m, i) => (i === xs.length - 1 ? fn(m) : m)));

  async function ask(question: string) {
    const q = question.trim();
    if (!q || !session || busy) return;
    setBusy(true);
    const sent = photos;
    setMessages((xs) => [...xs, { id: crypto.randomUUID(), role: 'user', text: q, citations: [], photos: sent }, { id: crypto.randomUUID(), role: 'assistant', text: '', citations: [], streaming: true }]);
    setText('');
    setPhotos([]);
    setShowUpload(false);
    setUploadKey((k) => k + 1);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      unwrap(await api.POST('/copilot/sessions/{id}/messages', { params: { path: { id: session } }, body: { text: q, ...(sent.length ? { upload_ids: sent.map((p) => p.upload_id) } : {}) } }));
      await streamUntilDone(`/copilot/sessions/${encodeURIComponent(session)}/stream`, {
        signal: ctrl.signal,
        onEvent: (m: SseMessage) => {
          if (m.event === 'token') patchLast((x) => ({ ...x, text: x.text + String(m.data.text ?? '') }));
          else if (m.event === 'citation') patchLast((x) => ({ ...x, citations: mergeCitations(x.citations, [m.data as unknown as Citation]) }));
          else if (m.event === 'message') {
            const final = m.data as unknown as CopilotMessage;
            patchLast((x) => ({ ...x, text: final.text ?? x.text, citations: final.citations ?? x.citations, safety: !!final.safety_verbatim, tier: final.tier, actions: final.actions }));
          } else if (m.event === 'error') patchLast((x) => ({ ...x, error: String(m.data.detail ?? m.data.message ?? 'The answer could not be completed.') }));
        },
      });
      patchLast((x) => ({ ...x, streaming: false }));
    } catch (e) {
      patchLast((x) => ({ ...x, streaming: false, error: errorMessage(e, 'Copilot is not reachable right now.') }));
    } finally {
      setBusy(false);
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(text);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void ask(text);
    }
  };

  /** Nothing happens until the engineer presses the button. */
  async function confirmAction(action: CopilotAction) {
    try {
      unwrap(await api.POST('/copilot/actions/{id}/confirm', { params: { path: { id: action.proposal_id } } }));
      setMessages((xs) => xs.map((m) => ({ ...m, actions: m.actions?.map((a) => (a.proposal_id === action.proposal_id ? { ...a, status: 'confirmed' as const } : a)) })));
      if (action.tool === 'open_finish') navigate(`/engineer/jobs/${id}/finish`);
      else {
        toast.success('Visit started');
        ctx.reload();
      }
    } catch (e) {
      toast.error('Could not do that', errorMessage(e));
    }
  }

  const sources = messages.reduce<Citation[]>((acc, m) => mergeCitations(acc, m.citations), []);

  if (ctx.status === 'loading') return <Loading label="Opening Copilot…" />;
  if (ctx.status === 'error')
    return (
      <div className="fs-page">
        <ErrorState title="Could not open this job" detail={ctx.error} onRetry={ctx.reload} />
      </div>
    );
  const { wo, ticket, pack } = ctx.data.data;

  return (
    <div className="fs-page" style={{ paddingBottom: 16, gap: 14 }}>
      <div className="fs-row-between fs-wrap">
        <div className="fs-row fs-wrap" style={{ gap: 10 }}>
          <Link to={`/engineer/jobs/${wo.wo_id}`} className="fs-back">
            <Icon name="arrowLeft" size={15} /> Back to job
          </Link>
          <span className="fs-badge fs-tone-brand" title="Copilot answers are scoped to this work order">
            <Icon name="ticket" size={12} /> {wo.wo_id} · {ticket?.summary ?? wo.ticket_id}
          </span>
          <PriorityBadge priority={pack.priority ?? ticket?.priority} />
          <StatusPill status={wo.status} />
        </div>
        <Link to={`/engineer/jobs/${wo.wo_id}/finish`} className="fs-btn fs-btn-secondary fs-btn-sm">
          <Icon name="checkCircle" size={15} /> Finish job
        </Link>
      </div>

      <div className="fs-split fs-split-chat">
        <section className="fs-card fs-chat" aria-label="Copilot conversation">
          <div ref={scroller} className="fs-chat-scroll" aria-live="polite">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', maxWidth: 560, textAlign: 'center' }}>
                <span className="fs-brand-mark" style={{ width: 48, height: 48, margin: '0 auto', borderRadius: 14 }}>
                  <Icon name="spark" size={24} />
                </span>
                <h2 className="fs-h2" style={{ fontSize: 19, marginTop: 14 }}>
                  Ask Copilot about this job
                </h2>
                <p className="fs-muted" style={{ marginTop: 6 }}>
                  Answers come from the manuals, SOPs, bulletins and past work orders you are cleared to see, with the exact section cited. You can attach a photo of an
                  error screen or label.
                </p>
                <div className="fs-row fs-wrap" style={{ justifyContent: 'center', marginTop: 16 }}>
                  {PROMPTS.map((p) => (
                    <button key={p} type="button" className="fs-chip" onClick={() => void ask(p)} disabled={!session || busy}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => <Bubble key={m.id} m={m} onCite={setViewing} onAction={(a) => void confirmAction(a)} />)
            )}
          </div>

          <form className="fs-composer" onSubmit={onSubmit}>
            {sessionError ? (
              <div style={{ marginBottom: 8 }}>
                <Notice tone="danger" title="Copilot is not available" action={<Button size="sm" variant="secondary" onClick={() => void openSession()}>Retry</Button>}>
                  {sessionError}
                </Notice>
              </div>
            ) : null}
            {showUpload ? (
              <div className="fs-card fs-card-pad" style={{ marginBottom: 10, boxShadow: 'none' }}>
                <UploadWidget key={uploadKey} kind="before" ticketId={wo.ticket_id} compact onChange={setPhotos} />
              </div>
            ) : null}
            <div className="fs-composer-box">
              <IconButton icon="camera" label={showUpload ? 'Hide photo upload' : 'Attach a photo'} size="sm" onClick={() => setShowUpload((s) => !s)} />
              <textarea
                aria-label="Ask Copilot"
                placeholder={session ? 'Ask about the fault, procedure, parts or safety…' : 'Starting Copilot…'}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKey}
                rows={1}
                disabled={!session}
              />
              <Button type="submit" size="sm" icon="send" busy={busy} disabled={!text.trim() || !session}>
                Send
              </Button>
            </div>
            <p className="fs-hint" style={{ marginTop: 6 }}>
              Copilot may be wrong. Follow the cited section and official safety procedures. Requests to bypass interlocks or safety devices are refused and reported to your
              lead.
            </p>
          </form>
        </section>

        <aside className="fs-stack fs-sticky" style={{ gap: 16 }}>
          <Card icon="book" title="Sources in this chat" subtitle="Tap a source to open the exact section">
            {sources.length === 0 ? (
              <Empty compact icon="book" message="Cited sections appear here as Copilot answers." />
            ) : (
              <div className="fs-stack-sm">
                {sources.map((c, i) => (
                  <button key={c.chunk_id} type="button" className="fs-cite" style={{ justifyContent: 'flex-start', padding: '8px 10px 8px 8px' }} onClick={() => setViewing(c)}>
                    <span className="fs-cite-n">S{i + 1}</span>
                    <span className="fs-cite-text">
                      {c.title ?? c.doc_id} · §{c.section_ref}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>
          <Card icon="info" title="How Copilot works">
            <ul className="fs-list fs-small">
              <li>Answers only from documents you are allowed to see.</li>
              <li>Every claim cites its section; no source means no answer.</li>
              <li>Safety procedures are shown word for word.</li>
              <li>It never changes the job by itself.</li>
            </ul>
          </Card>
        </aside>
      </div>
      <SectionViewer citation={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

function Bubble({ m, onCite, onAction }: { m: Msg; onCite: (c: Citation) => void; onAction: (a: CopilotAction) => void }) {
  const ai = m.role === 'assistant';
  const noSource = ai && !m.streaming && !m.error && m.text && m.citations.length === 0;
  return (
    <div className={`fs-msg ${ai ? 'fs-msg-ai' : 'fs-msg-user'}`}>
      <span className="fs-msg-avatar">{ai ? <Icon name="spark" size={15} /> : 'You'}</span>
      <div style={{ minWidth: 0 }}>
        {m.actions?.length && !m.streaming ? (
          <div className="fs-row fs-wrap" style={{ gap: 8, marginBottom: 8 }}>
            {m.actions.map((a) => (
              <Button key={a.proposal_id} size="sm" variant="secondary" icon="check" disabled={a.status === 'confirmed'} onClick={() => onAction(a)}>
                {a.status === 'confirmed' ? `${a.label}: done` : a.label}
              </Button>
            ))}
          </div>
        ) : null}
        {m.tier && TIER_LABEL[m.tier] && !m.safety ? (
          <div style={{ marginBottom: 8 }}>
            <Badge tone={m.tier === 'tier1' || m.tier === 'tier2' ? 'success' : 'neutral'}>{TIER_LABEL[m.tier]}</Badge>
          </div>
        ) : null}
        {m.safety ? (
          <div style={{ marginBottom: 8 }}>
            <Badge tone="warning">
              <Icon name="shield" size={12} /> Official safety procedure, shown as written
            </Badge>
          </div>
        ) : null}
        <div className="fs-bubble">
          {m.text || (m.streaming ? (
            <span className="fs-typing" aria-label="Copilot is typing">
              <span />
              <span />
              <span />
            </span>
          ) : null)}
        </div>
        {m.photos?.length ? (
          <div className="fs-msg-meta">
            {m.photos.map((p) => (
              <span key={p.upload_id} className="fs-attach">
                <img src={p.preview} alt="" /> {p.name}
              </span>
            ))}
          </div>
        ) : null}
        {ai && m.citations.length ? (
          <div className="fs-msg-meta" aria-label="Citations">
            {m.citations.map((c, i) => (
              <button key={c.chunk_id} type="button" className="fs-cite" onClick={() => onCite(c)} title={c.title ?? c.doc_id}>
                <span className="fs-cite-n">S{i + 1}</span>
                <span className="fs-cite-text">
                  {humanize(c.doc_type)} §{c.section_ref}
                </span>
              </button>
            ))}
          </div>
        ) : null}
        {noSource ? (
          <div className="fs-msg-meta">
            <Badge tone="warning">
              <Icon name="alert" size={12} /> No reliable source. Verify before acting
            </Badge>
          </div>
        ) : null}
        {m.error ? (
          <div className="fs-msg-meta">
            <Badge tone="danger">
              <Icon name="alert" size={12} /> {m.error}
            </Badge>
          </div>
        ) : null}
      </div>
    </div>
  );
}
