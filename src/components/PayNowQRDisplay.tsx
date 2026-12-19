import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Download, ExternalLink, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { paymentApi } from '@/lib/api';

interface Props {
  qrImageUrl: string;
  hostedInstructionsUrl?: string;
  paymentIntentId: string;
  onSuccess: (paymentIntentId: string) => void;
  onError: (error: string) => void;
  onExpired: () => void;
}

export function PayNowQRDisplay({ qrImageUrl, hostedInstructionsUrl, paymentIntentId, onSuccess, onError, onExpired }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(600);
  const expiresAt = useRef(Date.now() + 10 * 60 * 1000);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      const left = Math.max(0, Math.round((expiresAt.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(timerRef.current!);
        clearInterval(pollRef.current!);
        onExpired();
      }
    }, 1000);

    let inFlight = false;
    let done = false;
    const poll = async () => {
      if (inFlight || done) return;
      inFlight = true;
      try {
        const result = await paymentApi.confirm(paymentIntentId);
        if ((result as any).status === 'succeeded' && !done) {
          done = true;
          clearInterval(pollRef.current!);
          clearInterval(timerRef.current!);
          onSuccess(paymentIntentId);
        }
      } catch (err) {
        console.error('PayNow status check failed:', err);
      } finally {
        inFlight = false;
      }
    };

    pollRef.current = setInterval(poll, 3000);

    // Timers are throttled/frozen while the customer is in their bank app — check straight
    // away when they come back instead of waiting for the next tick.
    const onVisible = () => {
      if (document.visibilityState === 'visible') poll();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', poll);
    window.addEventListener('pageshow', poll);

    return () => {
      clearInterval(timerRef.current!);
      clearInterval(pollRef.current!);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', poll);
      window.removeEventListener('pageshow', poll);
    };
  }, []);

  const downloadQR = () => {
    // Open in new tab — user can long-press (mobile) or right-click → Save Image (desktop)
    window.open(qrImageUrl, '_blank');
  };

  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="v3-card p-5 space-y-4 text-center">
        <div>
          <p className="font-display font-semibold text-lg text-[#07302A]">Scan to Pay with PayNow</p>
          <p className="text-sm text-[#6D8F89] mt-1">Open your Singapore bank app and scan the QR code</p>
        </div>

        <div className="flex justify-center">
          <div className="border-4 border-[#0FB981]/20 rounded-2xl p-2 bg-white">
            <img src={qrImageUrl} alt="PayNow QR Code" className="w-64 h-64 object-contain" />
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-amber-500" />
          <span className="text-[#6D8F89]">
            Expires in{' '}
            <span className={`font-mono-v3 font-semibold tabular-nums ${secondsLeft < 60 ? 'text-destructive' : 'text-[#07302A]'}`}>
              {m}:{s.toString().padStart(2, '0')}
            </span>
          </span>
        </div>

        <div className="flex items-center justify-center gap-2 py-2 px-4 rounded-xl" style={{ background: 'rgba(15,185,129,.1)' }}>
          <Loader2 className="w-4 h-4 animate-spin text-[#0FB981]" />
          <span className="text-sm font-medium text-[#0FB981]">Waiting for payment confirmation...</span>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 gap-2" onClick={downloadQR}>
            <Download className="w-4 h-4" />
            Download QR
          </Button>
          {hostedInstructionsUrl && (
            <Button variant="outline" className="flex-1 gap-2" onClick={() => window.open(hostedInstructionsUrl, '_blank')}>
              <ExternalLink className="w-4 h-4" />
              Instructions
            </Button>
          )}
        </div>

        <p className="text-xs text-[#6D8F89]">DBS/POSB · OCBC · UOB · Standard Chartered · Citibank · HSBC · Maybank</p>
      </div>
    </motion.div>
  );
}
