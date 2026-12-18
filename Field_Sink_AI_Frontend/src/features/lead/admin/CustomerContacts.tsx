import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { Badge, Button, Drawer, Empty, ErrorState, FormField, Loading, Notice, PageHeader, SearchInput, Table, useToast, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage } from '../../../lib/format';
import { allPages } from '../shared/data';
import { PermissionGate, useCan } from '../shared/PermissionGate';

type Contact = components['schemas']['Contact'];
const q = (cursor?: string) => ({ limit: 100, ...(cursor ? { cursor } : {}) });

/**
 * Customer contacts (former Admin, now under Service Lead). The sign-off contact is the customer user who gets the in-app request to review and close
 * the ticket when the engineer finishes the job (D-036, no email, no OTP). API: GET/POST /admin/contacts, PUT /admin/contacts/{id}.
 */
export default function CustomerContacts() {
  return (
    <div className="fs-page">
      <PageHeader eyebrow="Administration" title="Customer contacts" description="Who to reach at each customer, and who reviews and closes completed work in the app." />
      <PermissionGate operations={['listContacts']} feature="Customer contacts">
        <ContactsBody />
      </PermissionGate>
    </div>
  );
}

function ContactsBody() {
  const canEdit = useCan('updateContact');
  const canCreate = useCan('createContact');
  const load = useCallback(() => allPages((c) => api.GET('/admin/contacts', { params: { query: q(c) } }).then(unwrap)), []);
  const data = useApi(load);
  const [query, setQuery] = useState('');
  const [customer, setCustomer] = useState('all');
  const [edit, setEdit] = useState<Contact | 'new' | null>(null);

  const all = useMemo(() => (data.status === 'ready' ? data.data : []), [data]);
  const customers = useMemo(() => [...new Set(all.map((c) => c.customer_id))].sort(), [all]);

  if (data.status === 'loading') return <Loading label="Loading contacts…" />;
  if (data.status === 'error') return <ErrorState title="Could not load contacts" detail={data.error} onRetry={data.reload} />;

  const ql = query.trim().toLowerCase();
  const rows = all.filter((c) => (customer === 'all' || c.customer_id === customer) && (!ql || [c.name, c.email, c.phone, c.customer_id].some((v) => v?.toLowerCase().includes(ql))));
  const missingSignoff = customers.filter((cid) => !all.some((c) => c.customer_id === cid && c.is_signoff));
  const placeholders = all.filter((c) => (c as Contact & { 'x-placeholder'?: boolean })['x-placeholder']).length;

  const columns: Column<Contact>[] = [
    {
      key: 'name',
      header: 'Contact',
      render: (c) => (
        <span>
          <strong style={{ color: 'var(--ink)' }}>{c.name}</strong>
          <div className="fs-muted fs-small fs-mono">{c.contact_id}</div>
        </span>
      ),
      sortValue: (c) => c.name,
    },
    { key: 'customer', header: 'Customer', render: (c) => <code>{c.customer_id}</code>, sortValue: (c) => c.customer_id },
    { key: 'email', header: 'Email', render: (c) => c.email || <span className="fs-muted">—</span>, sortValue: (c) => c.email },
    { key: 'phone', header: 'Phone', render: (c) => c.phone || <span className="fs-muted">—</span> },
    {
      key: 'flags',
      header: 'Role',
      render: (c) => (
        <span className="fs-row fs-wrap" style={{ gap: 6 }}>
          {c.is_signoff ? <Badge tone="brand">Sign-off contact</Badge> : <Badge tone="neutral">Contact</Badge>}
          {(c as Contact & { 'x-placeholder'?: boolean })['x-placeholder'] ? <Badge tone="warning">Placeholder</Badge> : null}
        </span>
      ),
      sortValue: (c) => (c.is_signoff ? 0 : 1),
    },
    {
      key: 'edit',
      header: '',
      align: 'right',
      render: (c) =>
        canEdit ? (
          <Button size="sm" variant="ghost" icon="edit" onClick={() => setEdit(c)}>
            Edit
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      {missingSignoff.length ? (
        <Notice tone="warning" title="Customers without a sign-off contact">
          {missingSignoff.join(', ')}: completed work for these customers has nobody to review and close it until a sign-off contact is set.
        </Notice>
      ) : null}
      {placeholders ? (
        <Notice tone="neutral" title={`${placeholders} placeholder contact${placeholders > 1 ? 's' : ''}`}>
          Fixture contacts marked as placeholders are fake values to replace with real details before testing with real customers.
        </Notice>
      ) : null}
      <div className="fs-card">
        <div className="fs-filters">
          <select className="fs-select" aria-label="Customer" value={customer} onChange={(e) => setCustomer(e.target.value)} style={{ width: 170 }}>
            <option value="all">All customers</option>
            {customers.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <SearchInput value={query} onChange={setQuery} placeholder="Search contacts" label="Search contacts" />
          <span style={{ flex: 1 }} />
          {canCreate ? (
            <Button icon="plus" onClick={() => setEdit('new')}>
              Add contact
            </Button>
          ) : null}
        </div>
        <Table caption="Customer contacts" columns={columns} rows={rows} rowKey={(c) => c.contact_id} empty={<Empty compact icon="contact" message="No contacts match." />} />
      </div>
      <ContactDrawer value={edit} customers={customers} onClose={() => setEdit(null)} onSaved={data.reload} />
    </>
  );
}

function ContactDrawer({ value, customers, onClose, onSaved }: { value: Contact | 'new' | null; customers: string[]; onClose: () => void; onSaved: () => void }) {
  const isNew = value === 'new';
  const current = value && value !== 'new' ? value : null;
  const blank = { customer_id: customers[0] ?? '', name: '', email: '', phone: '', is_signoff: false };
  const [form, setForm] = useState(blank);
  const [key, setKey] = useState<string | null>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = value === 'new' ? 'new' : (value?.contact_id ?? null);
  if (id !== key) {
    setKey(id);
    setError(null);
    setForm(current ? { customer_id: current.customer_id, name: current.name, email: current.email, phone: current.phone, is_signoff: current.is_signoff } : blank);
  }
  const valid = form.customer_id.trim() && form.name.trim() && (form.email.trim() || form.phone.trim());

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    const body = { ...form, customer_id: form.customer_id.trim(), name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), contact_id: current?.contact_id ?? '' };
    try {
      if (isNew) unwrap(await api.POST('/admin/contacts', { body }));
      else if (current) unwrap(await api.PUT('/admin/contacts/{id}', { params: { path: { id: current.contact_id } }, body }));
      toast.success(isNew ? 'Contact added' : 'Contact updated', body.name);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save the contact.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={isNew ? 'Add contact' : `Edit ${current?.name ?? ''}`}
      subtitle="Saved through the API and audited."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="contact-form" busy={busy} disabled={!valid}>
            Save
          </Button>
        </>
      }
    >
      <form id="contact-form" className="fs-stack" onSubmit={save}>
        <FormField label="Customer id" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} list="fs-customer-ids" required />
        <datalist id="fs-customer-ids">
          {customers.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <FormField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <FormField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} hint="Email or phone is required to identify the contact." />
        <label className="fs-toggle">
          <input type="checkbox" checked={form.is_signoff} onChange={(e) => setForm({ ...form, is_signoff: e.target.checked })} /> Sign-off contact (reviews and closes completed work in the app)
        </label>
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </form>
    </Drawer>
  );
}
