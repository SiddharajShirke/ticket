import { useState, type FormEvent } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Button, Card, FormField, Notice, Select, useToast } from '../../../components';
import { errorMessage, humanize } from '../../../lib/format';

const TYPES = ['manual', 'sop', 'bulletin', 'lesson'] as const;
const READERS = [
  { value: 'engineer', label: 'Engineers and leads' },
  { value: 'restricted', label: 'Certified engineers only' },
  { value: 'lead', label: 'Leads only' },
  { value: 'public', label: 'Everyone, including customers' },
];
type Upload = components['schemas']['KbUploadRequest'];
const BLANK = { title: '', doc_type: 'manual' as Upload['doc_type'], product_id: '', acl_role: 'engineer' as NonNullable<Upload['acl_role']> };

async function base64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Add a document to the knowledge base (POST /kb/uploads). A background job cuts it into searchable passages. */
export function UploadDocument({ products, onDone }: { products: string[]; onDone: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState(BLANK);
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
      unwrap(await api.POST('/kb/uploads', { body: { ...form, file_name: file.name, content_base64: await base64(file) } }));
      toast.success('Uploaded. It appears in the list once it has been processed.');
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
    <Card icon="book" title="Add a document" subtitle="Text, Markdown or HTML. The Copilot answers from it after processing.">
      <form className="fs-stack-sm" onSubmit={(e) => void send(e)}>
        <FormField label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <Select label="Type" value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value as Upload['doc_type'] })} options={TYPES.map((t) => ({ value: t, label: humanize(t) }))} />
        <FormField label="Product model id" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} list="fs-product-ids" required />
        <datalist id="fs-product-ids">
          {products.map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <Select label="Who may read it" value={form.acl_role} onChange={(e) => setForm({ ...form, acl_role: e.target.value as NonNullable<Upload['acl_role']> })} options={READERS} />
        <FormField key={fileKey} label="File" type="file" accept=".md,.txt,.html" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
        {error ? <Notice tone="danger">{error}</Notice> : null}
        <Button type="submit" icon="check" busy={busy} disabled={!ready}>
          Upload
        </Button>
      </form>
    </Card>
  );
}
