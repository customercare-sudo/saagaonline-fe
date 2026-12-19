// Terms & Privacy consent. The source of truth is the backend (GET /user/profile returns
// `consentRequired` / `currentConsentVersion`, POST /user/consent records it). The
// localStorage copy below is only a fallback for when the server can't be reached.
// CONSENT_VERSION is used when the server doesn't say which version is current; bump it
// together with the backend's CONSENT_VERSION setting when the documents change.
export const CONSENT_VERSION = '2026-10-24';

export const CONSENT_REQUIRED_EVENT = 'saaga:consent-required';

const userKey = (sub: string) => `saaga_consent_${sub}`;
const pendingKey = (email: string) => `saaga_consent_pending_${email.trim().toLowerCase()}`;

export function hasConsent(sub: string, version: string = CONSENT_VERSION): boolean {
  try {
    const raw = localStorage.getItem(userKey(sub));
    return !!raw && JSON.parse(raw).version === version;
  } catch {
    return false;
  }
}

export function recordConsent(sub: string, version: string = CONSENT_VERSION): void {
  try {
    localStorage.setItem(userKey(sub), JSON.stringify({ version, acceptedAt: new Date().toISOString() }));
  } catch {
    // storage unavailable: the server copy still stands
  }
}

// Sign-up happens before we know the user's id (and email confirmation may come later),
// so the tick-box on the sign-up form is parked under their email until first sign-in,
// when it is sent to the server.
export function setPendingConsent(email: string): void {
  try {
    localStorage.setItem(pendingKey(email), CONSENT_VERSION);
  } catch {
    // ignore
  }
}

export function consumePendingConsent(email: string): boolean {
  try {
    const ok = !!localStorage.getItem(pendingKey(email));
    localStorage.removeItem(pendingKey(email));
    return ok;
  } catch {
    return false;
  }
}

// Ask ConsentGate to re-check with the server and show itself (e.g. after a CONSENT_REQUIRED error)
export function requestConsent(): void {
  window.dispatchEvent(new Event(CONSENT_REQUIRED_EVENT));
}
