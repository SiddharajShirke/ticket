import { useState, type FormEvent } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Button, Card, FormField, Notice, Select, useToast } from '../../../components';
import { errorMessage, humanize } from '../../../lib/format';

const TYPES = ['manual', 'sop', 'bulletin'] as const;
const READERS = [
  { value: 'engineer', label: 'Engineers and leads' },
  { value: 'restricted', label: 'Certified engineers only' },
  { value: 'lead', label: 'Leads only' },
  { value: 'public', label: 'Everyone, including customers' },
];
type Upload = components['schemas']['KbUploadRequest'];
type KbDocument = components['schemas']['KbDocument'];
const BLANK = { title: '', doc_type: 'manual' as Upload['doc_type'], product_id: '', acl_role: 'engineer' as NonNullable<Upload['acl_role']>, certs: '' };

/** "HV-1, RAD-2" -> ["HV-1", "RAD-2"] */
function certList(text: string): string[] {
  return text
    .split(/[,;]/)
    .map((c) => c.trim())
    .filter(Boolean);
}

async function base64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** The form filled in from the document being replaced. */
function startFrom(doc: KbDocument | null | undefined) {
  if (!doc) return BLANK;
  const type = (TYPES as readonly string[]).includes(doc.doc_type) ? (doc.doc_type as Upload['doc_type']) : BLANK.doc_type;
  const reader = READERS.some((r) => r.value === doc.acl_role) ? (doc.acl_role as NonNullable<Upload['acl_role']>) : BLANK.acl_role;
  return { title: doc.title, doc_type: type, product_id: doc.product_id ?? '', acl_role: reader, certs: (doc.required_certs ?? []).join(', ') };
}

/** Add a document to the knowledge base (POST /kb/uploads), or a new version of one (`replacing`).
 * A background job cuts it into searchable passages. */
export function UploadDocument({ products, onDone, replacing, onCancelReplace }: { products: string[]; onDone: () => void; replacing?: KbDocument | null; onCancelReplace?: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState(() => startFrom(replacing));
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = file && form.title.trim() && form.product_id.trim();

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!file || !ready) return;
    setBusy(true);
    setError(null);
    try {
      const { certs, ...fields } = form;
      const required_certs = form.acl_role === 'restricted' ? certList(certs) : [];
      const replaces = replacing ? { replaces_doc_id: replacing.doc_id } : {};
      unwrap(await api.POST('/kb/uploads', { body: { ...fields, ...replaces, required_certs, file_name: file.name, content_base64: await base64(file) } }));
      toast.success(replacing ? 'New version uploaded. Its progress shows under Uploads.' : 'Uploaded. Its progress shows under Uploads.');
      setForm(BLANK);
      setFile(null);
      setFileKey((k) => k + 1);
      onDone();
    } catch (err) {
      setError(errorMessage(err, 'Could not upload the document'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card icon="book" title={replacing ? 'Replace a document' : 'Add a document'} subtitle="PDF, text, Markdown or HTML. The Copilot answers from it after processing.">
      <form className="fs-stack-sm" onSubmit={(e) => void send(e)}>
        {replacing ? (
          <Notice
            tone="info"
            title={`Replacing ${replacing.title}`}
            action={
              <Button size="sm" variant="ghost" onClick={onCancelReplace}>
                Cancel
              </Button>
            }
          >
            The new file keeps the id {replacing.doc_id} and becomes the next version. The old passages are swapped out in one step.
          </Notice>
        ) : null}
        <FormField label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <Select label="Type" value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value as Upload['doc_type'] })} options={TYPES.map((t) => ({ value: t, label: humanize(t) }))} />
        <FormField label="Product model id" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} list="fs-product-ids" required />
        <datalist id="fs-product-ids">
          {products.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <Select label="Who may read it" value={form.acl_role} onChange={(e) => setForm({ ...form, acl_role: e.target.value as NonNullable<Upload['acl_role']> })} options={READERS} />
        {form.acl_role === 'restricted' ? (
          <FormField
            label="Certificates needed (optional)"
            value={form.certs}
            onChange={(e) => setForm({ ...form, certs: e.target.value })}
            placeholder="for example HV-1, RAD-2"
            hint="Leave empty to use the certificates of the product's repairs."
          />
        ) : null}
        <FormField key={fileKey} label="File" type="file" accept=".pdf,.md,.txt,.html" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Button type="submit" icon="check" busy={busy} disabled={!ready}>
          {replacing ? 'Upload new version' : 'Upload'}
        </Button>
      </form>
    </Card>
  );
}
