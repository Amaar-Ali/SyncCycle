/** App lock — PIN hashed with SHA-256; WebAuthn optional where supported. */

export async function hashPin(pin: string): Promise<string> {
  const enc = new TextEncoder().encode(`synccycle-lock:${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyPin(pin: string, hash: string | null): Promise<boolean> {
  if (!hash) return false;
  const next = await hashPin(pin);
  return next === hash;
}

export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.PublicKeyCredential &&
    typeof window.PublicKeyCredential === 'function'
  );
}

export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnAvailable()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

const CRED_KEY = (uid: string) => `synccycle_webauthn_${uid}`;

export function getStoredCredentialId(uid: string): string | null {
  return localStorage.getItem(CRED_KEY(uid));
}

function bufferToBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let s = '';
  bytes.forEach((b) => {
    s += String.fromCharCode(b);
  });
  return btoa(s);
}

function base64ToBuffer(b64: string) {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes.buffer;
}

/** Register a platform authenticator (Touch ID / Windows Hello). Graceful no-op if unsupported. */
export async function registerBiometric(uid: string): Promise<boolean> {
  if (!(await isPlatformAuthenticatorAvailable())) return false;
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = new TextEncoder().encode(uid);
    const cred = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { name: 'SyncCycle', id: window.location.hostname },
        user: {
          id: userId,
          name: uid,
          displayName: 'SyncCycle user',
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!cred) return false;
    localStorage.setItem(CRED_KEY(uid), bufferToBase64(cred.rawId));
    return true;
  } catch (e) {
    console.warn('Biometric registration failed', e);
    return false;
  }
}

export async function authenticateBiometric(uid: string): Promise<boolean> {
  if (!(await isPlatformAuthenticatorAvailable())) return false;
  const id = getStoredCredentialId(uid);
  if (!id) return false;
  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64ToBuffer(id),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });
    return !!assertion;
  } catch (e) {
    console.warn('Biometric auth failed', e);
    return false;
  }
}

export function unlockSession(minutes = 30): string {
  const until = new Date(Date.now() + minutes * 60 * 1000).toISOString();
  sessionStorage.setItem('synccycle_unlocked_until', until);
  return until;
}

export function isSessionUnlocked(): boolean {
  const until = sessionStorage.getItem('synccycle_unlocked_until');
  if (!until) return false;
  return new Date(until).getTime() > Date.now();
}

export function lockSession() {
  sessionStorage.removeItem('synccycle_unlocked_until');
}
