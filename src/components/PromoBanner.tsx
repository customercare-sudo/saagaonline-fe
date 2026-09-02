import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, PartyPopper, ChevronRight } from 'lucide-react';
import { promotionsApi } from '@/lib/api';

const PARTICLES = ['✨', '💰', '🎉', '⭐'];

interface Particle {
  emoji: string;
  left: number;
  delay: number;
  duration: number;
  size: number;
}

export function PromoBanner({ onShopNow }: { onShopNow: () => void }) {
  const [usageCount, setUsageCount] = useState<number | null>(null);
  const [usageLimit, setUsageLimit] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchPromo = async () => {
      try {
        const res = await promotionsApi.getActive();
        if (cancelled) return;
        const promo = res.promotion ?? null;
        const limit = res.usageLimit ?? promo?.usageLimit ?? null;
        const count = res.usageCount ?? promo?.usageCount ?? null;
        if (limit != null) setUsageLimit(limit);
        if (count != null) setUsageCount(count);
      } catch {
        // Non-critical: banner still renders with generic copy if this fails
      }
    };
    fetchPromo();
    const interval = setInterval(fetchPromo, 20000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        emoji: PARTICLES[i % PARTICLES.length],
        left: Math.round(Math.random() * 92) + 2,
        delay: Math.round(Math.random() * 4000) / 1000,
        duration: 3.5 + Math.round(Math.random() * 2000) / 1000,
        size: 12 + Math.round(Math.random() * 10),
      })),
    []
  );

  const remaining = usageLimit != null && usageCount != null ? Math.max(usageLimit - usageCount, 0) : null;
  const claimedPct = usageLimit != null && usageCount != null ? Math.min((usageCount / usageLimit) * 100, 100) : 0;
  const soldOut = remaining !== null && remaining <= 0;

  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="px-4 mt-2"
    >
      <div className="relative overflow-hidden rounded-2xl shadow-lg border border-white/10">
        {/* Animated iridescent gradient background */}
        <div
          className="absolute inset-0 animate-promo-gradient"
          style={{
            backgroundImage:
              'linear-gradient(115deg, #7c3aed, #db2777, #f59e0b, #db2777, #7c3aed)',
          }}
        />

        {/* Diagonal shine sweep */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-50%] left-0 w-1/3 h-[220%] bg-white/25 blur-xl animate-promo-shine" />
        </div>

        {/* Decorative glow blobs */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {particles.map((p, i) => (
            <span
              key={i}
              className="absolute bottom-0 animate-promo-float"
              style={{
                left: `${p.left}%`,
                fontSize: `${p.size}px`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
            >
              {p.emoji}
            </span>
          ))}
        </div>

        {/* Scrolling ticker strip */}
        <div className="relative z-10 bg-black/20 overflow-hidden whitespace-nowrap py-1">
          <div className="inline-flex animate-promo-marquee">
            {Array.from({ length: 2 }).map((_, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-2 px-4 text-[10px] font-bold uppercase tracking-widest text-white/90"
              >
                🎉 First 100 Customers Only &nbsp;•&nbsp; Spend $99 SGD Get $200 SGD Value &nbsp;•&nbsp; We Cover The Extra $101 &nbsp;•&nbsp; You Save $101! &nbsp;•&nbsp;
              </span>
            ))}
          </div>
        </div>

        {/* $101 OFF starburst badge */}
        <div className="absolute top-3 right-3 z-20 animate-promo-badge">
          <div className="animate-promo-wobble flex flex-col items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-purple-900 shadow-lg ring-2 ring-white/60">
            <span className="text-[13px] font-extrabold leading-none">$101</span>
            <span className="text-[8px] font-bold leading-none mt-0.5">OFF</span>
          </div>
        </div>

        {/* Main content */}
        <div className="relative z-10 p-4 pt-3">
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-yellow-200 bg-white/10 px-2 py-0.5 rounded-full">
            <Flame className="w-3 h-3" />
            Limited Launch Offer
          </span>

          <h2 className="mt-2 text-xl font-extrabold text-white leading-tight tracking-tight drop-shadow-sm">
            Spend $99 SGD and get $200 SGD Value!
          </h2>
          <p className="text-white/85 text-[12px] leading-snug mt-1 max-w-[85%]">
            Fill your cart with $200 or more worth of your favourites and we will cover the extra $101 at checkout! You save $101!
          </p>

          {/* Live counter / progress */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-white/90 mb-1">
              <AnimatePresence mode="wait">
                {soldOut ? (
                  <motion.span
                    key="soldout"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="inline-flex items-center gap-1"
                  >
                    <PartyPopper className="w-3 h-3" /> All 100 spots claimed!
                  </motion.span>
                ) : remaining !== null ? (
                  <motion.span
                    key={remaining}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="animate-promo-glow inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15"
                  >
                    🔥 Only {remaining} spot{remaining === 1 ? '' : 's'} left!
                  </motion.span>
                ) : (
                  <span>First 100 customers only</span>
                )}
              </AnimatePresence>
              {usageCount != null && usageLimit != null && (
                <span className="text-white/70">
                  {usageCount}/{usageLimit} claimed
                </span>
              )}
            </div>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-yellow-300 to-amber-400"
                initial={{ width: 0 }}
                animate={{ width: `${claimedPct}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>

          <button
            onClick={onShopNow}
            className="mt-3 inline-flex items-center gap-1 bg-white text-purple-700 font-extrabold text-[12px] px-4 py-2 rounded-full shadow-md animate-promo-glow active:scale-95 transition-transform"
          >
            {soldOut ? 'Shop Now' : 'Grab This Deal'}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
