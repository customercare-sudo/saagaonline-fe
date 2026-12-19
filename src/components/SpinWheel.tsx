import { useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { Loader2, Lock, Sparkles } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import type { SpinResult, SpinSegment, SpinState } from '@/lib/rewardsApi';

const SIZE = 300;
const C = SIZE / 2;
const R = 140;
const SEGMENT_COLORS = ['#0B6E52', '#0FB981', '#0A3C63', '#F5B83D', '#12806A', '#1B5E9B'];

const polar = (angleDeg: number, radius: number) => {
  const a = (angleDeg * Math.PI) / 180;
  return { x: C + radius * Math.sin(a), y: C - radius * Math.cos(a) };
};

const segmentPath = (i: number, n: number) => {
  const seg = 360 / n;
  const p1 = polar(i * seg, R);
  const p2 = polar((i + 1) * seg, R);
  return `M${C},${C} L${p1.x},${p1.y} A${R},${R} 0 ${seg > 180 ? 1 : 0} 1 ${p2.x},${p2.y} Z`;
};

// Shown (dimmed, locked) until the backend provides a `spin` block — labels are "?" on purpose,
// so we never advertise prizes the server hasn't confirmed.
const PREVIEW_SEGMENTS: SpinSegment[] = Array.from({ length: 6 }, () => ({ label: '?', points: 0, value: 0 }));

const CONFETTI_COLORS = ['#0FB981', '#F5B83D', '#1B5E9B', '#ffffff', '#0B6E52'];

function Confetti({ burst }: { burst: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 320,
        y: -80 - Math.random() * 160,
        rotate: Math.random() * 720 - 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        delay: Math.random() * 0.12,
        w: 6 + Math.random() * 6,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burst]
  );
  if (!burst) return null;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible" aria-hidden>
      {pieces.map((p) => (
        <motion.span
          key={`${burst}-${p.id}`}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 220], opacity: [1, 1, 0], rotate: p.rotate }}
          transition={{ duration: 1.6, delay: p.delay, ease: 'easeOut' }}
          style={{ position: 'absolute', width: p.w, height: p.w * 0.6, background: p.color, borderRadius: 2 }}
        />
      ))}
    </div>
  );
}

interface SpinWheelProps {
  spin?: SpinState;
  onSpin: () => Promise<SpinResult>;
  onWon?: (result: SpinResult) => void;
}

export function SpinWheel({ spin, onSpin, onWon }: SpinWheelProps) {
  const reduceMotion = useReducedMotion();
  const rotation = useMotionValue(0);
  const current = useRef(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [burst, setBurst] = useState(0);
  const [usedUp, setUsedUp] = useState<string | null>(null); // nextSpinAt learned from a 409

  const available = !!spin?.enabled && spin.segments.length >= 2;
  const prizes = available ? spin!.segments : PREVIEW_SEGMENTS;
  const n = prizes.length;
  const seg = 360 / n;
  const nextSpinAt = usedUp || spin?.nextAvailableAt || null;
  const canSpin = available && spin!.available && !usedUp && !result;

  const spinNow = async () => {
    if (!canSpin || spinning) return;
    setSpinning(true);
    try {
      // The server picks the prize (and enforces once a month); the wheel only plays it back.
      const res = await onSpin();
      const index = Math.min(Math.max(0, res.result.segmentIndex), n - 1);
      const center = index * seg + seg / 2;
      const jitter = (Math.random() - 0.5) * seg * 0.55;
      const base = current.current;
      const settle = (((-(center + jitter) - base) % 360) + 360) % 360;
      const target = base + 360 * 6 + settle;
      current.current = target;

      animate(rotation, target, {
        duration: reduceMotion ? 0.4 : 5.2,
        ease: [0.12, 0.8, 0.18, 1],
        onComplete: () => {
          setResult(res);
          setBurst((b) => b + 1);
          setSpinning(false);
          onWon?.(res);
        },
      });
    } catch (err) {
      setSpinning(false);
      if (err instanceof ApiError && err.code === 'SPIN_ALREADY_USED') {
        const next = (err.body as { nextAvailableAt?: string } | undefined)?.nextAvailableAt;
        setUsedUp(next || new Date().toISOString());
        toast.info("You've already used this month's spin.");
      } else if (err instanceof ApiError && err.code === 'SPIN_DISABLED') {
        toast.info('The lucky spin is not available right now.');
      } else {
        console.error('Spin failed:', err);
        toast.error('Could not spin right now. Please try again.');
      }
    }
  };

  const nextLabel = nextSpinAt ? format(parseISO(nextSpinAt), 'd MMM yyyy') : null;

  return (
    <div className="v3-card p-5 overflow-hidden">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-4 h-4 text-[#F5B83D]" />
        <h3 className="font-display font-semibold text-base text-[#07302A]">Monthly Lucky Spin</h3>
      </div>
      <p className="text-xs text-[#6D8F89] mb-4">One free spin every month — every spin wins points.</p>

      <div className="relative mx-auto" style={{ width: SIZE, maxWidth: '100%' }}>
        {/* pointer */}
        <div className="absolute left-1/2 -top-1 z-20 -translate-x-1/2" aria-hidden>
          <svg width="34" height="40" viewBox="0 0 34 40">
            <path d="M17 38 L3 8 Q17 -4 31 8 Z" fill="#F5B83D" stroke="#07302A" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="17" cy="12" r="3.5" fill="#07302A" />
          </svg>
        </div>

        <div className="relative rounded-full p-2" style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 14px 30px -14px rgba(6,39,74,.8)' }}>
          <motion.div style={{ rotate: rotation }} className={!available ? 'opacity-50 grayscale-[.4]' : ''}>
            <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-auto block" role="img" aria-label={available ? 'Prize wheel' : 'Prize wheel (coming soon)'}>
              {prizes.map((p, i) => (
                <g key={i}>
                  <path d={segmentPath(i, n)} fill={SEGMENT_COLORS[i % SEGMENT_COLORS.length]} stroke="#F4F8F7" strokeWidth="2" />
                  <g transform={`rotate(${i * seg + seg / 2} ${C} ${C})`}>
                    <text x={C} y={C - 92} textAnchor="middle" fontSize="26" fontWeight="800" fill={SEGMENT_COLORS[i % SEGMENT_COLORS.length] === '#F5B83D' ? '#07302A' : '#fff'} style={{ fontFamily: 'inherit' }}>
                      {available ? `+${p.points}` : '?'}
                    </text>
                    {available && (
                      <text x={C} y={C - 72} textAnchor="middle" fontSize="11" fontWeight="600" letterSpacing="1" fill={SEGMENT_COLORS[i % SEGMENT_COLORS.length] === '#F5B83D' ? '#07302A' : 'rgba(255,255,255,.85)'}>
                        PTS
                      </text>
                    )}
                  </g>
                </g>
              ))}
              <circle cx={C} cy={C} r={R} fill="none" stroke="#F4F8F7" strokeWidth="4" />
            </svg>
          </motion.div>

          {/* hub */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full flex items-center justify-center border-4 border-white shadow-lg" style={{ background: 'linear-gradient(140deg,#07302A,#0A3C63)' }}>
              {!available ? <Lock className="w-5 h-5 text-white/80" /> : spinning ? <Loader2 className="w-5 h-5 text-white animate-spin" /> : <Sparkles className="w-5 h-5 text-[#F5B83D]" />}
            </div>
          </div>
        </div>

        <Confetti burst={burst} />
      </div>

      <div className="mt-5 text-center" aria-live="polite">
        {result ? (
          <div>
            <p className="font-display font-bold text-xl text-[#07302A]">You won {result.result.points} points! 🎉</p>
            <p className="text-sm text-[#6D8F89] mt-1">
              Worth S${result.result.value.toFixed(2)}, added to your balance. Next spin: {format(parseISO(result.nextAvailableAt), 'd MMM yyyy')}
            </p>
          </div>
        ) : !available ? (
          <>
            <Button size="xl" className="w-full" disabled>
              Coming soon
            </Button>
            <p className="text-xs text-[#6D8F89] mt-2">The monthly spin is launching shortly.</p>
          </>
        ) : canSpin ? (
          <Button size="xl" className="w-full" onClick={spinNow} disabled={spinning}>
            {spinning ? 'Spinning…' : 'Spin the wheel'}
          </Button>
        ) : (
          <>
            <Button size="xl" className="w-full" disabled>
              Spin used this month
            </Button>
            <p className="text-xs text-[#6D8F89] mt-2">
              {nextLabel ? `Your next spin unlocks on ${nextLabel}.` : 'Come back next month for another spin.'}
              {spin?.lastSpin ? ` You won ${spin.lastSpin.points} points.` : ''}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
