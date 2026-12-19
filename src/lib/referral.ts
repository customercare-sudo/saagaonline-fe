// Invite codes. A code reaches us from a shared link (…/auth?mode=signup&ref=CODE) or the
// "Invite code" box on the sign-up form. It is parked here until the customer is signed in, then
// ReferralHandler sends it to POST /points/referral/apply (which accepts it once only).
export const SHOP_URL = 'https://shop.saagaonline.com';

const KEY = 'saaga_referral_code';

export const normalizeReferralCode = (raw: string | null | undefined): string | null => {
  const code = (raw || '').trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(code) ? code : null;
};

export function getStoredReferralCode(): string | null {
  try {
    return normalizeReferralCode(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function storeReferralCode(raw: string | null | undefined): void {
  const code = normalizeReferralCode(raw);
  if (!code) return;
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // storage unavailable: the customer can still enter the code on the Rewards page
  }
}

export function clearStoredReferralCode(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export const inviteLink = (code: string) => `${SHOP_URL}/auth?mode=signup&ref=${encodeURIComponent(code)}`;

// Why the server refused a code (REFERRAL_NOT_ELIGIBLE `reason`), in words for the customer
export const REFERRAL_REASONS: Record<string, string> = {
  UNKNOWN_CODE: "That invite code doesn't exist. Please check it and try again.",
  OWN_CODE: "You can't use your own invite code.",
  ALREADY_HAS_ORDER: 'Invite codes are for new customers who haven’t placed an order yet.',
  ALREADY_REFERRED: "You've already used an invite code.",
  LIMIT_REACHED: 'That invite code has reached its limit.',
};
