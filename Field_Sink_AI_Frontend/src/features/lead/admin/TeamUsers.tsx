import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { api } from '../../../api/client';
import type { components } from '../../../api/generated/schema';
import { unwrap } from '../../../api/unwrap';
import { ROLE_LABEL } from '../../../app/nav.registry';
import { rolesOf } from '../../../app/registry';
import { ROUTES } from '../../../app/routes.registry';
import { Avatar, Badge, Button, Drawer, Empty, ErrorState, FormField, Loading, Notice, PageHeader, SearchInput, Select, Table, Tabs, useToast, type Column } from '../../../components';
import { useApi } from '../../../hooks/useApi';
import { errorMessage, formatDate } from '../../../lib/format';
import { allPages } from '../shared/data';
import { PermissionGate, useCan } from '../shared/PermissionGate';

type S = components['schemas'];
type Tab = 'users' | 'certs';

const q = (cursor?: string) => ({ limit: 100, ...(cursor ? { cursor } : {}) });
const DAY = 86_400_000;

/**
 * Team & access (former Admin, now under Service Lead): users and engineer certifications.
 * API: GET/POST /admin/users, PUT /admin/users/{id}, GET/POST /admin/certifications, PUT /admin/certifications/{id}.
 * C1 marks these admin-only; the PermissionGate shows the honest unavailable state until CC-002.
 * Roles offered are the three app roles from the route registry; no Admin role is offered.
 */
export default function TeamUsers() {
  return (
    <div className="fs-page">
      <PageHeader eyebrow="Administration" title="Team & users" description="People who can sign in, their role, and which product models each engineer is certified for." />
      <PermissionGate operations={['listUsers', 'listCertifications']} feature="Team & users">
        <TeamBody />
      </PermissionGate>
    </div>
  );
}

function TeamBody() {
  const canUsers = useCan('listUsers');
  const canCerts = useCan('listCertifications');
  const canEditUser = useCan('updateUser');
  const canCreateUser = useCan('createUser');
  const canEditCert = useCan('updateCertification');
  const canCreateCert = useCan('createCertification');
  const load = useCallback(async () => {
    const [users, certs] = await Promise.all([
      canUsers ? allPages((c) => api.GET('/admin/users', { params: { query: q(c) } }).then(unwrap)) : Promise.resolve([] as S['Me'][]),
      canCerts ? allPages((c) => api.GET('/admin/certifications', { params: { query: q(c) } }).then(unwrap)) : Promise.resolve([] as S['Certification'][]),
    ]);
    return { users, certs };
  }, [canUsers, canCerts]);
  const data = useApi(load);
  const [tab, setTab] = useState<Tab>(canUsers ? 'users' : 'certs');
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [editUser, setEditUser] = useState<S['Me'] | 'new' | null>(null);
  const [editCert, setEditCert] = useState<S['Certification'] | 'new' | null>(null);

  const users = useMemo(() => (data.status === 'ready' ? data.data.users : []), [data]);
  // certifications name the engineer record, which for the loaded data differs from the sign-in id
  const names = useMemo(() => new Map(users.map((u) => [u.engineer_id ?? u.user_id, u.name])), [users]);

  if (data.status === 'loading') return <Loading label="Loading the team…" />;
  if (data.status === 'error') return <ErrorState title="Could not load the team" detail={data.error} onRetry={data.reload} />;

  const { certs } = data.data;
  const ql = query.trim().toLowerCase();
  const userRows = users.filter((u) => (role === 'all' || u.role === role) && (!ql || [u.name, u.email, u.phone, u.user_id].some((v) => v?.toLowerCase().includes(ql))));
  const certRows = certs.filter((c) => !ql || [c.engineer_id, c.model_id, names.get(c.engineer_id)].some((v) => v?.toLowerCase().includes(ql)));
  const roles = [...new Set(users.map((u) => u.role))];

  const userColumns: Column<S['Me']>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (u) => (
        <span className="fs-row" style={{ gap: 10 }}>
          <Avatar name={u.name} size={30} />
          <span>
            <strong style={{ color: 'var(--ink)' }}>{u.name}</strong>
            <div className="fs-muted fs-small fs-mono">{u.user_id}</div>
          </span>
        </span>
      ),
      sortValue: (u) => u.name,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (ROLE_LABEL[u.role] ? <Badge tone="brand">{ROLE_LABEL[u.role]}</Badge> : <Badge tone="neutral">{u.role} (not an app role)</Badge>),
      sortValue: (u) => u.role,
    },
    { key: 'email', header: 'Email', render: (u) => u.email ?? <span className="fs-muted">—</span>, sortValue: (u) => u.email ?? '' },
    { key: 'phone', header: 'Phone', render: (u) => u.phone ?? <span className="fs-muted">—</span> },
    {
      key: 'edit',
      header: '',
      align: 'right',
      render: (u) =>
        canEditUser ? (
          <Button size="sm" variant="ghost" icon="edit" onClick={() => setEditUser(u)}>
            Edit
          </Button>
        ) : null,
    },
  ];

  const certColumns: Column<S['Certification']>[] = [
    {
      key: 'engineer',
      header: 'Engineer',
      render: (c) => (
        <span>
          <strong style={{ color: 'var(--ink)' }}>{names.get(c.engineer_id) ?? c.engineer_id}</strong>
          <div className="fs-muted fs-small fs-mono">{c.engineer_id}</div>
        </span>
      ),
      sortValue: (c) => names.get(c.engineer_id) ?? c.engineer_id,
    },
    { key: 'model', header: 'Product model', render: (c) => <code>{c.model_id}</code>, sortValue: (c) => c.model_id },
    {
      key: 'expires',
      header: 'Expires',
      render: (c) => {
        const left = new Date(c.expires_on).getTime() - Date.now();
        return (
          <span className="fs-row" style={{ gap: 8 }}>
            {formatDate(c.expires_on)}
            {left < 0 ? <Badge tone="danger">Expired</Badge> : left < 30 * DAY ? <Badge tone="warning">Expires soon</Badge> : null}
          </span>
        );
      },
      sortValue: (c) => c.expires_on,
    },
    {
      key: 'edit',
      header: '',
      align: 'right',
      render: (c) =>
        canEditCert ? (
          <Button size="sm" variant="ghost" icon="edit" onClick={() => setEditCert(c)}>
            Edit
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <div className="fs-card">
        <div className="fs-filters">
          <Tabs
            label="Section"
            value={tab}
            onChange={setTab}
            items={[
              ...(canUsers ? [{ key: 'users' as const, label: 'Users', count: users.length }] : []),
              ...(canCerts ? [{ key: 'certs' as const, label: 'Certifications', count: certs.length }] : []),
            ]}
          />
          <span style={{ flex: 1 }} />
          {tab === 'users' ? (
            <select className="fs-select" aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} style={{ width: 160 }}>
              <option value="all">All roles</option>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r] ?? r}
                </option>
              ))}
            </select>
          ) : null}
          <SearchInput value={query} onChange={setQuery} placeholder={tab === 'users' ? 'Search people' : 'Search certifications'} label="Search" />
          {tab === 'users' && canCreateUser ? (
            <Button icon="plus" onClick={() => setEditUser('new')}>
              Add user
            </Button>
          ) : null}
          {tab === 'certs' && canCreateCert ? (
            <Button icon="plus" onClick={() => setEditCert('new')}>
              Add certification
            </Button>
          ) : null}
        </div>
        {tab === 'users' ? (
          <Table caption="Users" columns={userColumns} rows={userRows} rowKey={(u) => u.user_id} empty={<Empty compact icon="users" message="No users match." />} />
        ) : (
          <Table caption="Certifications" columns={certColumns} rows={certRows} rowKey={(c) => c.cert_id ?? `${c.engineer_id}-${c.model_id}`} empty={<Empty compact icon="badge" message="No certifications match." />} />
        )}
      </div>
      <p className="fs-hint">Certifications decide which restricted documents an engineer may see in Copilot. The API enforces this; the app never shows a restricted section to an uncertified engineer.</p>

      <UserDrawer value={editUser} onClose={() => setEditUser(null)} onSaved={data.reload} />
      <CertDrawer value={editCert} engineers={users.filter((u) => u.role === 'engineer')} onClose={() => setEditCert(null)} onSaved={data.reload} />
    </>
  );
}

function UserDrawer({ value, onClose, onSaved }: { value: S['Me'] | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const isNew = value === 'new';
  const current = value && value !== 'new' ? value : null;
  const appRoles = rolesOf(ROUTES);
  const [form, setForm] = useState({ name: '', role: appRoles[0] ?? '', email: '', phone: '' });
  const [key, setKey] = useState<string | null>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = value === 'new' ? 'new' : (value?.user_id ?? null);
  if (id !== key) {
    setKey(id);
    setError(null);
    setForm(current ? { name: current.name, role: current.role, email: current.email ?? '', phone: current.phone ?? '' } : { name: '', role: appRoles[0] ?? '', email: '', phone: '' });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.role) return;
    setBusy(true);
    setError(null);
    const body = { name: form.name.trim(), role: form.role, email: form.email.trim() || null, phone: form.phone.trim() || null };
    try {
      if (isNew) unwrap(await api.POST('/admin/users', { body }));
      else if (current) unwrap(await api.PUT('/admin/users/{id}', { params: { path: { id: current.user_id } }, body }));
      toast.success(isNew ? 'User added' : 'User updated', body.name);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save the user.'));
    } finally {
      setBusy(false);
    }
  }

  const roleOptions = [...appRoles, ...(current && !appRoles.includes(current.role) ? [current.role] : [])].map((r) => ({ value: r, label: ROLE_LABEL[r] ?? r }));

  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={isNew ? 'Add user' : `Edit ${current?.name ?? ''}`}
      subtitle="Changes are saved through the API and audited."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" busy={busy} disabled={!form.name.trim()}>
            {isNew ? 'Add user' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="user-form" className="fs-stack" onSubmit={save}>
        <FormField label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={roleOptions} hint="Customer, Field engineer or Service lead. There is no separate Admin role." />
        <FormField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <FormField label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} hint="Contact number for the team." />
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </form>
    </Drawer>
  );
}

function CertDrawer({ value, engineers, onClose, onSaved }: { value: S['Certification'] | 'new' | null; engineers: S['Me'][]; onClose: () => void; onSaved: () => void }) {
  const isNew = value === 'new';
  const current = value && value !== 'new' ? value : null;
  const [form, setForm] = useState({ engineer_id: '', model_id: '', expires_on: '' });
  const [key, setKey] = useState<string | null>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = value === 'new' ? 'new' : (value?.cert_id ?? null);
  if (id !== key) {
    setKey(id);
    setError(null);
    setForm(current ? { engineer_id: current.engineer_id, model_id: current.model_id, expires_on: current.expires_on } : { engineer_id: engineers[0]?.engineer_id ?? engineers[0]?.user_id ?? '', model_id: '', expires_on: '' });
  }

  const valid = form.engineer_id && form.model_id.trim() && form.expires_on;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    const body = { engineer_id: form.engineer_id, model_id: form.model_id.trim(), expires_on: form.expires_on };
    try {
      if (isNew) unwrap(await api.POST('/admin/certifications', { body }));
      else if (current?.cert_id) unwrap(await api.PUT('/admin/certifications/{id}', { params: { path: { id: current.cert_id } }, body: { ...body, cert_id: current.cert_id } }));
      toast.success(isNew ? 'Certification added' : 'Certification updated', `${body.engineer_id} · ${body.model_id}`);
      onSaved();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not save the certification.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open={!!value}
      onClose={onClose}
      title={isNew ? 'Add certification' : 'Edit certification'}
      subtitle="Controls access to restricted documents for this product model."
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="cert-form" busy={busy} disabled={!valid}>
            Save
          </Button>
        </>
      }
    >
      <form id="cert-form" className="fs-stack" onSubmit={save}>
        <Select
          label="Engineer"
          value={form.engineer_id}
          onChange={(e) => setForm({ ...form, engineer_id: e.target.value })}
          options={[...engineers.map((u) => ({ value: u.engineer_id ?? u.user_id, label: `${u.name} (${u.engineer_id ?? u.user_id})` })), ...(current && !engineers.some((u) => (u.engineer_id ?? u.user_id) === current.engineer_id) ? [{ value: current.engineer_id, label: current.engineer_id }] : [])]}
        />
        <FormField label="Product model" value={form.model_id} onChange={(e) => setForm({ ...form, model_id: e.target.value })} placeholder="Model id, for example from the asset record" required />
        <FormField label="Expires on" type="date" value={form.expires_on} onChange={(e) => setForm({ ...form, expires_on: e.target.value })} required />
        {error ? <Notice tone="danger">{error}</Notice> : null}
      </form>
    </Drawer>
  );
}
