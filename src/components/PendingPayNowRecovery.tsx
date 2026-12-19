import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ordersApi, paymentApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { bumpPendingPayNowAttempts, clearPendingPayNow, loadPendingPayNow } from '@/lib/pendingPayNow';

const MAX_ATTEMPTS = 5;
const QR_LIFETIME_MS = 10 * 60 * 1000;

// Finishes PayNow orders whose payment succeeded while this app was backgrounded/closed.
// On the checkout page the live QR's own polling handles the current intent, so only
// older ones are picked up there.
export function PendingPayNowRecovery() {
  const { isAuthenticated } = useAuth();
  const { clearCart } = useCart();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isAuthenticated) return;

    let running = false;
    const run = async () => {
      if (running) return;
      const onCheckout = pathname === '/checkout';
      const list = loadPendingPayNow().filter((p) => !onCheckout || Date.now() - p.createdAt > QR_LIFETIME_MS);
      if (!list.length) return;
      running = true;
      try {
        for (const pending of list) {
          try {
            const intent = (await paymentApi.confirm(pending.paymentIntentId)) as { status?: string };
            if (intent.status === 'canceled') {
              clearPendingPayNow(pending.paymentIntentId);
              continue;
            }
            if (intent.status !== 'succeeded') continue; // not paid (yet) — try again on next focus

            const res = await ordersApi.create({
              ...pending.orderData,
              paymentIntentId: pending.paymentIntentId,
            } as Parameters<typeof ordersApi.create>[0]);
            clearPendingPayNow(pending.paymentIntentId);
            await clearCart();
            toast.success('Your PayNow payment was received and your order is placed!');
            navigate(`/orders/${res.order.orderId}`);
            return;
          } catch (err) {
            console.error('PayNow recovery failed:', err);
            // The Stripe webhook also creates this order, so stop retrying after a few failures
            if (bumpPendingPayNowAttempts(pending.paymentIntentId) >= MAX_ATTEMPTS) {
              clearPendingPayNow(pending.paymentIntentId);
            }
          }
        }
      } finally {
        running = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') run();
    };

    run();
    const timer = setInterval(run, 15000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', run);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', run);
    };
  }, [isAuthenticated, pathname]);

  return null;
}
