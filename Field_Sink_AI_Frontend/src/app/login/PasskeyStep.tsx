import { useEffect, useRef, useState } from 'react';
import { api } from '../../api/client';
import { unwrap } from '../../api/unwrap';
import { Button, Icon, Notice } from '../../components';
import { runCeremony } from './webauthn';

export const PASSKEY_MESSAGE = 'fs:passkey';

/**
 * The passkey screen. It is a page of its own that the sign-in page shows inside an iframe: the browser's passkey
 * prompt belongs to this frame, and the sign-in page only hears the result (postMessage, same origin).
 * The short-lived mfa token comes in the address fragment, so it is never sent to a server or written to a log.
 */
export default function PasskeyStep() {
  const token = new URLSearchParams(window.location.hash.slice(1)).get('t') ?? '';
  const [kind, setKind] = useState<'register' | 'authenticate' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const begun = unwrap(await api.POST('/auth/passkey/options', { body: { mfa_token: token } }));
      setKind(begun.kind);
      const credential = await runCeremony(begun.kind, begun.options as never);
      const session = unwrap(await api.POST('/auth/passkey/verify', { body: { step_token: begun.step_token, credential: credential as never } }));
      window.parent.postMessage({ type: PASSKEY_MESSAGE, session }, window.location.origin);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The passkey could not be checked.');
      setBusy(false);
    }
  }

  useEffect(() => {
    if (started.current || !token) return;
    started.current = true;
    void run(); // the browser asks for the passkey straight away
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fs-stack" style={{ padding: 16, textAlign: 'center' }}>
      <span className="fs-brand-mark" style={{ width: 44, height: 44, margin: '0 auto', borderRadius: 14 }}>
        <Icon name="lock" size={20} />
      </span>
      <h2 className="fs-h2" style={{ fontSize: 18, margin: 0 }}>
        {kind === 'register' ? 'Set up your passkey' : 'Confirm with your passkey'}
      </h2>
      <p className="fs-muted fs-small" style={{ margin: 0 }}>
        {kind === 'register'
          ? 'Your device will ask you to create a passkey (fingerprint, face, PIN or a security key). You will use it every time you sign in.'
          : 'Your device will ask you to confirm it is you.'}
      </p>
      {error || !token ? <Notice tone="danger">{token ? error : 'This step has expired. Go back and sign in again.'}</Notice> : null}
      {token ? (
        <Button onClick={() => void run()} busy={busy} variant={error ? 'primary' : 'secondary'}>
          {error ? 'Try again' : 'Continue'}
        </Button>
      ) : null}
    </div>
  );
}
