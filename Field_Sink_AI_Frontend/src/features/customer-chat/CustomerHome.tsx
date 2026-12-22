import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { components } from '../../api/generated/schema';
import { streamUntilDone, type SseMessage } from '../../api/sse';
import { unwrap } from '../../api/unwrap';
import { useSession } from '../../app/providers/session';
import { Button, Card, Empty, Icon, IconButton, Modal, Notice, StatusPill } from '../../components';
import { useApi } from '../../hooks/useApi';
import { errorMessage, relativeTime } from '../../lib/format';
import { isDone } from '../../lib/status';
import { UploadWidget, type UploadedFile } from '../images/UploadWidget';
import { customerStatusText, loadMyTickets } from './data';

type S = components['schemas'];

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  streaming?: boolean;
  error?: string;
  photos?: UploadedFile[];
  sources?: string[];
}

interface Conversation {
  threadId: string | null;
  ticketId: string | null;
  ticketStatus: string | null;
  messages: Msg[];
}

// Messages stay in memory. A new visit starts an empty chat; earlier chats are read only when the customer opens History.
const EMPTY: Conversation = { threadId: null, ticketId: null, ticketStatus: null, messages: [] };

// Ways to begin a message, for medical imaging equipment. Prompts only: nothing here is shown as data.
const STARTERS = ['No exposure when I press the button', 'Images are too dark or noisy', 'There is an error code on the screen', 'The machine does not power on'];

/**
 * Customer support chat (FSA-212 chat UI, FSA-205 photo upload, FSA-571 resilient streaming).
 * API: POST /chat/threads, POST /chat/threads/{id}/messages (202), GET /chat/threads/{id}/stream (SSE).
 * The first message opens a ticket on the server; the ticket card appears when the API reports it.
 * Nothing is diagnosed or promised by the UI: all replies come from the API stream.
 */
export default function CustomerHome() {
  const { user } = useSession();
  const [conv, setConv] = useState<Conversation>(EMPTY); // a new chat always starts empty; earlier chats open only from History
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<UploadedFile[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const [reconnecting, setReconnecting] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<S['ChatThreadSummary'][] | null>(null);
  const loadRecent = useCallback(() => loadMyTickets(), []);
  const recent = useApi(loadRecent);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conv.messages]);

  async function openHistory() {
    const { data } = await api.GET('/chat/threads', { params: { query: { limit: 30 } } });
    setHistory(data?.items ?? []);
  }

  async function openEarlier(id: string) {
    const { data } = await api.GET('/chat/threads/{id}', { params: { path: { id } } });
    if (!data) return;
    const messages = (data.messages ?? []).map((m) => ({ id: m.message_id, role: m.role as Msg['role'], text: m.text }));
    setConv({ threadId: id, ticketId: data.ticket_id ?? null, ticketStatus: null, messages });
    setHistory(null);
  }

  const patchLast = (fn: (m: Msg) => Msg) => setConv((c) => ({ ...c, messages: c.messages.map((m, i) => (i === c.messages.length - 1 ? fn(m) : m)) }));

  async function ensureThread(): Promise<string> {
    if (conv.threadId) return conv.threadId;
    const t = unwrap(await api.POST('/chat/threads', { body: { language: navigator.language?.slice(0, 2) || 'en' } }));
    setConv((c) => ({ ...c, threadId: t.thread_id, ticketId: t.ticket_id ?? c.ticketId }));
    return t.thread_id;
  }

  async function send(raw: string) {
    const q = raw.trim();
    if (!q || busy) return;
    setBusy(true);
    setStartError(null);
    const sent = photos;
    setConv((c) => ({
      ...c,
      messages: [...c.messages, { id: crypto.randomUUID(), role: 'user', text: q, photos: sent }, { id: crypto.randomUUID(), role: 'assistant', text: '', streaming: true }],
    }));
    setText('');
    setPhotos([]);
    setShowUpload(false);
    setUploadKey((k) => k + 1);
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const threadId = await ensureThread();
      unwrap(await api.POST('/chat/threads/{id}/messages', { params: { path: { id: threadId } }, body: { text: q, ...(sent.length ? { upload_ids: sent.map((p) => p.upload_id) } : {}) } }));
      await streamUntilDone(`/chat/threads/${encodeURIComponent(threadId)}/stream`, {
        signal: ctrl.signal,
        maxRetries: 4,
        onRetry: () => setReconnecting(true),
        onEvent: (m: SseMessage) => {
          setReconnecting(false);
          if (m.event === 'token') {
            patchLast((x) => ({ ...x, text: x.text + String(m.data.text ?? '') }));
          } else if (m.event === 'message') {
            const final = m.data as unknown as S['ChatMessage'];
            patchLast((x) => ({ ...x, text: final.text ?? x.text }));
          } else if (m.event === 'citation') {
            const title = String(m.data.title ?? m.data.doc_id ?? '');
            if (title) patchLast((x) => ({ ...x, sources: Array.from(new Set([...(x.sources ?? []), title])) }));
          } else if (m.event === 'status') {
            const ticket_id = typeof m.data.ticket_id === 'string' ? m.data.ticket_id : null;
            const status = typeof m.data.status === 'string' ? m.data.status : null;
            setConv((c) => ({ ...c, ticketId: ticket_id ?? c.ticketId, ticketStatus: status ?? c.ticketStatus }));
            recent.reload();
          } else if (m.event === 'error') {
            patchLast((x) => ({ ...x, error: String(m.data.detail ?? m.data.message ?? 'The reply could not be completed.') }));
          }
        },
      });
      patchLast((x) => ({ ...x, streaming: false }));
      if (!conv.ticketId) {
        // The thread may now carry the ticket id even if no status event arrived.
        const detail = await api.GET('/chat/threads/{id}', { params: { path: { id: threadId } } });
        if (detail.data?.ticket_id) setConv((c) => ({ ...c, ticketId: detail.data!.ticket_id ?? c.ticketId }));
      }
    } catch (e) {
      patchLast((x) => ({ ...x, streaming: false, error: errorMessage(e, 'We could not reach the assistant. Your message may not have been sent. Please try again.') }));
      if (!conv.threadId) setStartError(errorMessage(e, 'Could not start the chat.'));
    } finally {
      setBusy(false);
      setReconnecting(false);
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(text);
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send(text);
    }
  };
  const newChat = () => {
    abort.current?.abort();
    setConv({ threadId: null, ticketId: null, ticketStatus: null, messages: [] });
    setStartError(null);
  };

  const first = user?.name?.split(/\s+/)[0];
  const open = recent.status === 'ready' ? recent.data.filter((t) => !isDone(t.status)) : [];

  return (
    <div className="fs-page" style={{ paddingBottom: 16, gap: 14 }}>
      {history ? (
        <Modal open onClose={() => setHistory(null)} title="Earlier chats" description="Open one to read it again.">
          {history.length === 0 ? (
            <Empty compact icon="chat" message="You have no earlier chats." />
          ) : (
            <div className="fs-stack-sm">
              {history.map((h) => (
                <button key={h.thread_id} type="button" className="fs-ticket-row" onClick={() => void openEarlier(h.thread_id)}>
                  <span>{h.first_message || 'Chat'}</span>
                  <span className="fs-muted fs-tiny">
                    {relativeTime(h.created_at)}
                    {h.ticket_id ? ` · ${h.ticket_id}` : ''}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Modal>
      ) : null}
      <div className="fs-row-between fs-wrap">
        <div>
          <p className="fs-eyebrow">Support</p>
          <h1 className="fs-h1">{first ? `Hi ${first}, how can we help?` : 'How can we help?'}</h1>
        </div>
        <div className="fs-row" style={{ gap: 8 }}>
          {conv.messages.length ? (
            <Button variant="secondary" size="sm" icon="plus" onClick={newChat} disabled={busy}>
              New request
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" icon="clock" onClick={() => void openHistory()} disabled={busy}>
            History
          </Button>
          <Link to="/customer/tickets" className="fs-btn fs-btn-ghost fs-btn-sm">
            <Icon name="ticket" size={15} /> My tickets
          </Link>
        </div>
      </div>

      <div className="fs-split fs-split-chat">
        <section className="fs-card fs-chat" aria-label="Support chat">
          <div ref={scroller} className="fs-chat-scroll" aria-live="polite">
            {conv.messages.length === 0 ? (
              <div style={{ margin: 'auto', maxWidth: 560, textAlign: 'center' }}>
                <span className="fs-brand-mark" style={{ width: 52, height: 52, margin: '0 auto', borderRadius: 16 }}>
                  <Icon name="chat" size={24} />
                </span>
                <h2 className="fs-h2" style={{ fontSize: 20, marginTop: 14 }}>
                  Tell us what is wrong
                </h2>
                <p className="fs-muted" style={{ marginTop: 6 }}>
                  Describe the problem in your own words. A photo of the machine, its label or the error on the display helps us send the right engineer with the right
                  parts.
                </p>
                <div className="fs-row fs-wrap" style={{ justifyContent: 'center', marginTop: 18 }}>
                  {STARTERS.map((p) => (
                    <button key={p} type="button" className="fs-chip" onClick={() => setText(p)} disabled={busy}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              conv.messages.map((m) => <Bubble key={m.id} m={m} />)
            )}
            {conv.ticketId ? <TicketCreatedCard ticketId={conv.ticketId} status={conv.ticketStatus} /> : null}
          </div>

          <form className="fs-composer" onSubmit={onSubmit}>
            {startError ? (
              <div style={{ marginBottom: 8 }}>
                <Notice tone="danger" title="The chat could not start">
                  {startError}
                </Notice>
              </div>
            ) : null}
            {reconnecting ? (
              <div style={{ marginBottom: 8 }}>
                <Notice tone="info">Connection dropped. Reconnecting and resuming the reply…</Notice>
              </div>
            ) : null}
            {showUpload && conv.ticketId ? (
              <div className="fs-card fs-card-pad" style={{ marginBottom: 10, boxShadow: 'none' }}>
                <UploadWidget key={uploadKey} kind="customer" ticketId={conv.ticketId} compact onChange={setPhotos} />
              </div>
            ) : null}
            <div className="fs-composer-box">
              <IconButton icon="camera" label={showUpload ? 'Hide photo upload' : 'Add a photo'} size="sm" disabled={!conv.ticketId} title={conv.ticketId ? undefined : 'You can add photos as soon as your ticket is created'} onClick={() => setShowUpload((s) => !s)} />
              <textarea
                aria-label="Describe the problem"
                placeholder={conv.messages.length ? 'Reply to the assistant…' : 'For example: the pump trips a few seconds after starting'}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={onKey}
                rows={1}
              />
              <Button type="submit" size="sm" icon="send" busy={busy} disabled={!text.trim()}>
                Send
              </Button>
            </div>
            <p className="fs-hint" style={{ marginTop: 6 }}>
              Replies are written by an AI assistant. For anything unsafe (smoke, sparks, gas smell), switch the unit off and keep
              clear.
            </p>
          </form>
        </section>

        <aside className="fs-stack fs-sticky" style={{ gap: 16 }}>
          <Card icon="ticket" title="Your open tickets" actions={<Link to="/customer/tickets" className="fs-link fs-small">View all</Link>}>
            {recent.status === 'loading' ? (
              <p className="fs-muted fs-small">Loading…</p>
            ) : recent.status === 'error' ? (
              <Notice tone="danger">{recent.error}</Notice>
            ) : open.length === 0 ? (
              <Empty compact icon="ticket" message="No open tickets. Start a chat to report a fault." />
            ) : (
              <div className="fs-stack-sm">
                {open.slice(0, 4).map((t) => (
                  <Link key={t.ticket_id} to={`/customer/tickets/${t.ticket_id}`} className="fs-mini-row">
                    <span style={{ minWidth: 0 }}>
                      <strong className="fs-ellipsis">{t.summary ?? t.ticket_id}</strong>
                      <small className="fs-muted">
                        {t.ticket_id} · {relativeTime(t.created_at)}
                      </small>
                    </span>
                    <StatusPill status={t.status} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card icon="info" title="What happens next">
            <ol className="fs-steps-list">
              <li>
                <strong>We diagnose</strong>
                <span>Your description and photos are matched to the right fault and fix.</span>
              </li>
              <li>
                <strong>An engineer visits</strong>
                <span>They arrive with the procedure, parts and tools for your machine.</span>
              </li>
              <li>
                <strong>You confirm</strong>
                <span>When the work is done you get a notification here. Review, rate and close your ticket, or tap “Fix didn’t work”.</span>
              </li>
            </ol>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function TicketCreatedCard({ ticketId, status }: { ticketId: string; status: string | null }) {
  return (
    <div className="fs-ticket-card" role="status">
      <span className="fs-card-title-icon">
        <Icon name="checkCircle" size={18} />
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="fs-row fs-wrap" style={{ gap: 8 }}>
          <strong>Ticket {ticketId}</strong>
          {status ? <StatusPill status={status} /> : null}
        </div>
        <p className="fs-muted fs-small" style={{ margin: '2px 0 0' }}>
          {status ? customerStatusText(status) : 'Your request is logged. You can follow its progress at any time.'}
        </p>
      </div>
      <Link to={`/customer/tickets/${ticketId}`} className="fs-btn fs-btn-secondary fs-btn-sm">
        Track ticket <Icon name="arrowRight" size={14} />
      </Link>
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  const ai = m.role === 'assistant';
  return (
    <div className={`fs-msg ${ai ? 'fs-msg-ai' : 'fs-msg-user'}`}>
      <span className="fs-msg-avatar">{ai ? <Icon name="spark" size={15} /> : 'You'}</span>
      <div style={{ minWidth: 0 }}>
        <div className="fs-bubble">
          {m.text ||
            (m.streaming ? (
              <span className="fs-typing" aria-label="The assistant is typing">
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
        {ai && m.sources?.length ? (
          <div className="fs-msg-meta fs-small fs-muted">
            <Icon name="book" size={13} /> Based on: {m.sources.join(', ')}
          </div>
        ) : null}
        {m.error ? (
          <div className="fs-msg-meta">
            <span className="fs-badge fs-tone-danger">
              <Icon name="alert" size={12} /> {m.error}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
