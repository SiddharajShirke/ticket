/** Browser side of passkeys: JSON options from the server in, the authenticator's answer out (binary as base64url). */

const toBytes = (text: string): ArrayBuffer => {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)).buffer;
};

const toText = (buffer: ArrayBuffer): string =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

type Descriptor = { id: string; type: string; transports?: string[] };
type Options = { challenge: string; user?: { id: string; name: string; displayName: string }; excludeCredentials?: Descriptor[]; allowCredentials?: Descriptor[] } & Record<string, unknown>;

const descriptors = (list?: Descriptor[]) => list?.map((d) => ({ ...d, id: toBytes(d.id) })) as PublicKeyCredentialDescriptor[] | undefined;

/** Ask the authenticator to make (kind "register") or use (kind "authenticate") a passkey. */
export async function runCeremony(kind: 'register' | 'authenticate', options: Options): Promise<Record<string, unknown>> {
  if (!window.PublicKeyCredential || !navigator.credentials) throw new Error('This browser cannot use passkeys.');
  const common = { challenge: toBytes(options.challenge) };
  let credential: PublicKeyCredential | null;
  if (kind === 'register') {
    credential = (await navigator.credentials.create({
      publicKey: {
        ...(options as object),
        ...common,
        user: { ...options.user!, id: toBytes(options.user!.id) },
        excludeCredentials: descriptors(options.excludeCredentials),
      } as PublicKeyCredentialCreationOptions,
    })) as PublicKeyCredential | null;
  } else {
    credential = (await navigator.credentials.get({
      publicKey: { ...(options as object), ...common, allowCredentials: descriptors(options.allowCredentials) } as PublicKeyCredentialRequestOptions,
    })) as PublicKeyCredential | null;
  }
  if (!credential) throw new Error('No passkey was chosen.');
  const r = credential.response as AuthenticatorAttestationResponse & AuthenticatorAssertionResponse;
  const response: Record<string, string | string[]> = { clientDataJSON: toText(r.clientDataJSON) };
  if (kind === 'register') {
    response.attestationObject = toText(r.attestationObject);
    response.transports = r.getTransports?.() ?? [];
  } else {
    response.authenticatorData = toText(r.authenticatorData);
    response.signature = toText(r.signature);
    if (r.userHandle) response.userHandle = toText(r.userHandle);
  }
  return { id: credential.id, rawId: toText(credential.rawId), type: credential.type, response };
}
