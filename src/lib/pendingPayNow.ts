// PayNow is paid in the customer's bank app, so the browser/WebView that showed the QR is
// often backgrounded or killed before it sees the payment succeed — and the order was then
// never created from this side. We park the order details here when the QR is shown so
// PendingPayNowRecovery can finish the order the next time the app is opened or refocused.
// Kept as a list: a customer who retries creates a new intent, and the earlier one may
// still be the one that gets paid.
const KEY = 'pending_paynow_orders';
const MAX_AGE_MS = 60 * 60 * 1000;
const MAX_ENTRIES = 5;

export interface PendingPayNow {
  paymentIntentId: string;
  createdAt: number;
  attempts: number;
  orderData: Record<string, unknown>;
}

function write(list: PendingPayNow[]): void {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
  } catch {
    // storage unavailable: the server-side webhook is still the safety net
  }
}

export function loadPendingPayNow(): PendingPayNow[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const list = (JSON.parse(raw) as PendingPayNow[]).filter(
      (p) => p.paymentIntentId && Date.now() - p.createdAt <= MAX_AGE_MS
    );
    return list;
  } catch {
    return [];
  }
}

export function savePendingPayNow(p: Omit<PendingPayNow, 'attempts'>): void {
  const rest = loadPendingPayNow().filter((x) => x.paymentIntentId !== p.paymentIntentId);
  write([...rest, { ...p, attempts: 0 }].slice(-MAX_ENTRIES));
}

export function bumpPendingPayNowAttempts(paymentIntentId: string): number {
  const list = loadPendingPayNow();
  const entry = list.find((x) => x.paymentIntentId === paymentIntentId);
  if (!entry) return 0;
  entry.attempts += 1;
  write(list);
  return entry.attempts;
}

export function clearPendingPayNow(paymentIntentId: string): void {
  write(loadPendingPayNow().filter((x) => x.paymentIntentId !== paymentIntentId));
}
