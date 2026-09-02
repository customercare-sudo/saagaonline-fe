import { useState, useEffect, useRef } from 'react';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { motion } from 'framer-motion';
import { Lock, Loader2, ShieldCheck, Download, ExternalLink, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StripeCardFormProps {
  onPaymentSuccess: (paymentIntentId: string) => void;
  onPaymentError: (error: string) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
  amount?: number;
  clientSecret?: string;
  pendingOrderData?: Record<string, unknown>;
}

interface PayNowData {
  imageUrlPng: string;
  hostedInstructionsUrl: string;
  paymentIntentId: string;
  expiresAt: number;
}

export function StripeCardForm({
  onPaymentSuccess,
  onPaymentError,
  isProcessing,
  setIsProcessing,
  amount,
  clientSecret,
  pendingOrderData,
}: StripeCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [payNowData, setPayNowData] = useState<PayNowData | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startPolling = (secret: string, intentId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      if (!stripe) return;
      const { paymentIntent } = await stripe.retrievePaymentIntent(secret);
      if (paymentIntent?.status === 'succeeded') {
        clearInterval(pollRef.current!);
        clearInterval(timerRef.current!);
        onPaymentSuccess(intentId);
      } else if (paymentIntent?.status === 'canceled' || paymentIntent?.status === 'payment_failed') {
        clearInterval(pollRef.current!);
        clearInterval(timerRef.current!);
        setPayNowData(null);
        onPaymentError('PayNow payment was not completed.');
        setIsProcessing(false);
      }
    }, 3000);
  };

  const startCountdown = (expiresAt: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const tick = () => setSecondsLeft(Math.max(0, Math.round((expiresAt - Date.now()) / 1000)));
    tick();
    timerRef.current = setInterval(tick, 1000);
  };

  const handleSubmit = async () => {
    if (!stripe || !elements) return;
    setIsProcessing(true);
    setErrorMessage(null);

    // Save order data so we can complete order creation if 3DS redirects away
    if (pendingOrderData) {
      localStorage.setItem('pending_checkout_order', JSON.stringify(pendingOrderData));
    }

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.origin + '/payment-return' },
      redirect: 'if_required',
    });

    if (error) {
      setErrorMessage(error.message || 'Payment failed');
      onPaymentError(error.message || 'Payment failed');
      setIsProcessing(false);
    } else if (paymentIntent?.status === 'succeeded') {
      onPaymentSuccess(paymentIntent.id);
    } else if (paymentIntent?.status === 'requires_action') {
      const next = (paymentIntent as any).next_action;
      if (next?.type === 'paynow_display_qr_code' && next.paynow_display_qr_code?.image_url_png) {
        const qr = next.paynow_display_qr_code;
        const expiresAt = Date.now() + 10 * 60 * 1000; // PayNow QRs expire in ~10 min
        setPayNowData({
          imageUrlPng: qr.image_url_png,
          hostedInstructionsUrl: qr.hosted_instructions_url,
          paymentIntentId: paymentIntent.id,
          expiresAt,
        });
        startCountdown(expiresAt);
        startPolling(clientSecret || '', paymentIntent.id);
        setIsProcessing(false);
      } else {
        setErrorMessage('Payment requires additional action. Please try again.');
        setIsProcessing(false);
      }
    } else {
      setErrorMessage('Payment was not completed. Please try again.');
      setIsProcessing(false);
    }
  };

  const downloadQR = async () => {
    if (!payNowData) return;
    try {
      const res = await fetch(payNowData.imageUrlPng);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'paynow-qr.png';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(payNowData.imageUrlPng, '_blank');
    }
  };

  const formatCountdown = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (payNowData) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4 mt-4"
      >
        <div className="v3-card p-5 space-y-4 text-center">
          <div className="space-y-1">
            <p className="font-display font-semibold text-lg text-[#07302A]">Scan to Pay with PayNow</p>
            <p className="text-sm text-[#6D8F89]">
              Open your Singapore bank app and scan the QR code below
            </p>
          </div>

          {/* QR Code */}
          <div className="flex justify-center">
            <div className="border-4 border-[#0FB981]/20 rounded-2xl p-2 bg-white">
              <img
                src={payNowData.imageUrlPng}
                alt="PayNow QR Code"
                className="w-64 h-64 object-contain"
              />
            </div>
          </div>

          {/* Countdown */}
          <div className="flex items-center justify-center gap-2 text-sm">
            <Clock className="w-4 h-4 text-amber-500" />
            <span className="text-[#6D8F89]">
              QR expires in{' '}
              <span className={`font-mono-v3 font-semibold tabular-nums ${secondsLeft < 60 ? 'text-destructive' : 'text-[#07302A]'}`}>
                {formatCountdown(secondsLeft)}
              </span>
            </span>
          </div>

          {/* Waiting indicator */}
          <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl" style={{ background: 'rgba(15,185,129,.1)' }}>
            <Loader2 className="w-4 h-4 animate-spin text-[#0FB981]" />
            <span className="text-sm font-medium text-[#0FB981]">Waiting for payment confirmation...</span>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={downloadQR}
            >
              <Download className="w-4 h-4" />
              Download QR
            </Button>
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={() => window.open(payNowData.hostedInstructionsUrl, '_blank')}
            >
              <ExternalLink className="w-4 h-4" />
              View on Stripe
            </Button>
          </div>

          <p className="text-xs text-[#6D8F89]">
            Supported banks: DBS/POSB, OCBC, UOB, Standard Chartered, Citibank, HSBC, Maybank
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 mt-4"
    >
      <div className="v3-card p-4 space-y-4">
        <PaymentElement
          options={{
            layout: 'tabs',
          }}
        />

        {errorMessage && (
          <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-xl">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-[#6D8F89] pt-2 border-t border-[rgba(7,48,42,.07)]">
          <ShieldCheck className="w-4 h-4 text-success" />
          <span>PCI-compliant. Card data is handled securely by Stripe — never touches our servers.</span>
        </div>
      </div>

      <Button
        size="lg"
        className="w-full"
        onClick={handleSubmit}
        disabled={!stripe || !elements || isProcessing}
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            Processing Payment...
          </>
        ) : (
          <>
            <Lock className="w-4 h-4 mr-2" />
            Pay Now{amount !== undefined ? ` — $${amount.toFixed(2)}` : ''}
          </>
        )}
      </Button>
    </motion.div>
  );
}
