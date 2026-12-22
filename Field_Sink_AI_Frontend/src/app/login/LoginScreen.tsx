import { useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { ThemeButton, Button, FormField, Icon, Loading, Notice } from '../../components';
import { LoginIllustration } from './LoginIllustration';
import { ApiProblem, PasskeyNeeded } from '../../api/auth';
import { PASSKEY_MESSAGE } from './PasskeyStep';
import { useSession } from '../providers/session';
import { homePathFor } from '../registry';
import type { RouteEntry } from '../routes.registry';

const message = (e: unknown) => (e instanceof ApiProblem ? (e.detail ?? e.title) : 'Something went wrong. Try again.');

function looksLikeContact(v: string) {
  const s = v.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) || /^\+?[\d\s()-]{7,}$/.test(s);
}

/**
 * Sign-in with email or phone + password (C1 `login`, POST /auth/login; FSA-113, FSA-363).
 * Role-based access: the person never picks a role. The server returns the role with the token, GET /me returns the
 * permissions, and the app opens that role's home from the route registry. An account whose role has no screens in
 * this app is signed out again with a clear message. Demo accounts for mock mode are in src/mocks/demoAccounts.ts and README_BACKEND_INTEGRATION.md (not shown on the page).
 */
export function LoginScreen({ entries }: { entries: RouteEntry[] }) {
  const s = useSession();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [passkey, setPasskey] = useState<{ token: string; enroll: boolean } | null>(null);
  const { completePasskey, logout } = s;

  // The passkey screen (an iframe of this site) tells us when it has finished.
  useEffect(() => {
    if (!passkey) return;
    const heard = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== PASSKEY_MESSAGE) return;
      void (async () => {
        const role = await completePasskey(e.data.session);
        if (!homePathFor(entries, role)) {
          await logout();
          setPasskey(null);
          setError('This account has no access to this app. Contact your service lead.');
        }
      })();
    };
    window.addEventListener('message', heard);
    return () => window.removeEventListener('message', heard);
  }, [passkey, completePasskey, logout, entries]);

  if (s.status === 'loading') return <Loading label="Restoring your session…" />;
  if (s.status === 'authed' && s.role) {
    const home = homePathFor(entries, s.role);
    if (home) return <Navigate to={home} replace />;
  }

  const idError = touched && !looksLikeContact(identifier) ? 'Enter your work email address.' : null;
  const pwError = touched && !password ? 'Enter your password or phone number.' : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!looksLikeContact(identifier) || !password) return;
    setBusy(true);
    setError(null);
    try {
      const role = await s.login(identifier.trim(), password);
      if (!homePathFor(entries, role)) {
        await s.logout();
        setError('This account has no access to this app. Contact your service lead.');
      }
    } catch (err) {
      if (err instanceof PasskeyNeeded) setPasskey({ token: err.mfaToken, enroll: err.enroll });
      else setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fs-login">
      <section className="fs-login-art" aria-hidden="false">
        <div className="fs-row" style={{ gap: 12 }}>
          <span className="fs-brand-mark" style={{ width: 40, height: 40 }}>
            <Icon name="logo" size={22} strokeWidth={2.2} />
          </span>
          <div>
            <div className="fs-brand-name" style={{ fontSize: 17 }}>
              FieldServe <span>AI</span>
            </div>
            <div className="fs-brand-sub">Field service &amp; work-order platform</div>
          </div>
        </div>

        <div className="fs-login-hero">
          <p className="fs-eyebrow" style={{ color: 'var(--panel-accent)' }}>
            Field service, end to end
          </p>
          <h1 className="fs-login-headline">
            Every repair, from first report to <span>closed job</span>.
          </h1>
          <p className="fs-login-lede">AI triage, guided engineers and live oversight for service leads, in one secure workspace.</p>
          <LoginIllustration />
        </div>

        <div className="fs-login-foot">
          <span className="fs-row" style={{ gap: 6 }}>
            <Icon name="shield" size={14} /> Role-based access
          </span>
          <span className="fs-row" style={{ gap: 6 }}>
            <Icon name="history" size={14} /> Every action audited
          </span>
          <span className="fs-row" style={{ gap: 6 }}>
            <Icon name="lock" size={14} /> Secure sessions
          </span>
        </div>
      </section>

      <section className="fs-login-panel">
        <div className="fs-login-card">
          <span style={{ float: 'right' }}>
            <ThemeButton />
          </span>
          <span className="fs-badge fs-tone-brand">
            <Icon name="lock" size={12} /> Secure sign-in
          </span>
          <h2>Sign in</h2>
          <p className="fs-muted" style={{ margin: '0 0 22px' }}>
            Welcome back. Customers use their registered phone number.
          </p>

          {passkey ? (
            <div className="fs-stack">
              <iframe
                title="Confirm with your passkey"
                src={`/passkey-step#t=${encodeURIComponent(passkey.token)}`}
                allow="publickey-credentials-get; publickey-credentials-create"
                style={{ width: '100%', height: 300, border: 0, borderRadius: 12 }}
              />
              <Button variant="ghost" onClick={() => setPasskey(null)}>
                Back to sign in
              </Button>
            </div>
          ) : null}
          <form onSubmit={submit} className="fs-stack" noValidate hidden={!!passkey}>
            <FormField
              label="Email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              inputMode="email"
              placeholder="name@company.com"
              error={idError}
              required
              data-autofocus
            />
            <div className="fs-password">
              <FormField
                label="Password or phone number"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Password, or phone for customers"
                error={pwError}
                required
              />
              <button type="button" className="fs-password-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                <Icon name="eye" size={16} />
              </button>
            </div>
            {error ? (
              <Notice tone="danger" title="Could not sign in">
                {error}
              </Notice>
            ) : null}
            <Button type="submit" busy={busy} size="lg" block iconRight="arrowRight">
              Sign in
            </Button>
          </form>
          <p className="fs-login-help">
            <Icon name="lock" size={13} /> Your role is set by your organisation. You will land on your own dashboard.
          </p>

        </div>
      </section>
    </div>
  );
}
