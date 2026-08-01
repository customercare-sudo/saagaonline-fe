import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ordersApi } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';

export default function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paymentIntentId = searchParams.get('payment_intent');
    const redirectStatus = searchParams.get('redirect_status');

    if (redirectStatus !== 'succeeded' || !paymentIntentId) {
      setError('Payment was not completed. Please try again.');
      return;
    }

    const pendingJson = localStorage.getItem('pending_checkout_order');
    if (!pendingJson) {
      // No saved order data — payment may have already been handled
      navigate('/orders', { replace: true });
      return;
    }

    let pendingOrder: Record<string, unknown>;
    try {
      pendingOrder = JSON.parse(pendingJson);
    } catch {
      setError('Could not restore order details. Please contact support with your payment confirmation.');
      return;
    }

    ordersApi
      .create({ ...pendingOrder, paymentIntentId } as Parameters<typeof ordersApi.create>[0])
      .then((res) => {
        localStorage.removeItem('pending_checkout_order');
        clearCart();
        navigate(`/orders/${res.order.orderId}`, { replace: true });
      })
      .catch((err) => {
        console.error('Order creation failed after 3DS redirect:', err);
        setError(
          'Payment succeeded but we could not create your order. Please contact support and quote payment ID: ' +
            paymentIntentId
        );
      });
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-sm">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto" />
          <p className="font-semibold text-destructive">Something went wrong</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
        <p className="font-medium">Completing your order...</p>
        <p className="text-sm text-muted-foreground">Please don't close this page</p>
      </div>
    </div>
  );
}
