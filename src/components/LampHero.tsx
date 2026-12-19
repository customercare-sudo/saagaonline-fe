import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { promotionsApi, ActivePromotionResponse, PromotionItem } from '@/lib/api';
import { toast } from 'sonner';

const HOLD_MS = 1100;
const CIRC = 352;
const storageKey = (code: string) => `saaga_wish_granted_${code || 'default'}`;

function normalizePromos(res: ActivePromotionResponse | null): PromotionItem[] {
  const raw = res?.promotions;
  const list = Array.isArray(raw) ? raw.filter((p): p is PromotionItem => !!p) : [];
  if (list.length) return list;
  if (res?.promotion) return [res.promotion];
  return [];
}

function LampCard({ promo }: { promo: PromotionItem }) {
  const code = promo.code ?? '';
  const uid = useId().replace(/:/g, '');
  const ringGid = `ringG-${uid}`;
  const metalId = `metal-${uid}`;
  const [granted, setGranted] = useState(() => {
    try {
      return localStorage.getItem(storageKey(code)) === '1';
    } catch {
      return false;
    }
  });
  const [holding, setHolding] = useState(false);

  const ringRef = useRef<SVGCircleElement>(null);
  const rafRef = useRef<number | null>(null);
  const t0Ref = useRef(0);
  const puffRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const grantedRef = useRef(granted);
  grantedRef.current = granted;

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  const usageLimit = promo.usageLimit ?? 100;
  const usageCount = promo.usageCount ?? 0;
  const minAmount = promo.minPurchaseAmount ?? promo.minOrderAmount ?? 200;
  const discountValue = promo.discountValue ?? 101;
  const isPercent = promo.discountType === 'percentage';
  const claimedPct = usageLimit ? Math.min((usageCount / usageLimit) * 100, 100) : 0;
  const soldOut =
    promo.soldOut ??
    (promo.remaining != null ? promo.remaining <= 0 : usageLimit != null ? usageCount >= usageLimit : false);
  const payAmount = Math.max(minAmount - (isPercent ? 0 : discountValue), 0);
  const creditLabel = isPercent ? `${discountValue.toFixed(0)}% off` : `$${discountValue.toFixed(0)} credit`;

  const setRing = (frac: number) => {
    if (ringRef.current) ringRef.current.style.strokeDashoffset = String(CIRC - CIRC * frac);
  };

  const grant = () => {
    setGranted(true);
    try {
      localStorage.setItem(storageKey(code), '1');
    } catch {
      // Non-critical: purely a local UI memory of the claim animation
    }
    setRing(1);
    puffRefs.current.forEach((el, i) => {
      if (!el) return;
      el.style.setProperty('--dx', `${i * 13 - 32}px`);
      el.style.animationDelay = `${i * 0.09}s`;
      el.classList.remove('go');
      void el.offsetWidth;
      el.classList.add('go');
    });
    toast.success(
      isPercent
        ? `Wish granted! ${discountValue.toFixed(0)}% off unlocks automatically once your cart hits $${minAmount.toFixed(0)}.`
        : `Wish granted! $${discountValue.toFixed(0)} credit unlocks automatically once your cart hits $${minAmount.toFixed(0)}.`
    );
  };

  const tick = (now: number) => {
    const frac = Math.min((now - t0Ref.current) / HOLD_MS, 1);
    setRing(frac);
    if (frac >= 1) {
      grant();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  };

  const start = (e: React.SyntheticEvent) => {
    if (grantedRef.current || soldOut) return;
    e.preventDefault();
    setHolding(true);
    t0Ref.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (grantedRef.current) return;
    setHolding(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setRing(0);
  };

  const hintText = soldOut && !granted
    ? `All ${usageLimit} spots claimed — the deal still applies automatically at checkout`
    : granted
    ? `${creditLabel} applied — spend $${minAmount.toFixed(0)} to use it`
    : code
    ? `Code ${code} · auto-applies at checkout over $${minAmount.toFixed(0)}`
    : `Auto-applies at checkout over $${minAmount.toFixed(0)}`;

  return (
    <div
      className="relative rounded-[23.5px] p-4 pb-4 overflow-hidden h-full"
      style={{
        background:
          'radial-gradient(340px 200px at 86% 16%, rgba(79,227,174,.22), transparent 64%), linear-gradient(150deg, rgba(6,60,50,.96), rgba(6,38,60,.97))',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.12)',
      }}
    >
      {granted && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(320px 200px at 78% 26%, rgba(79,227,174,.4), transparent 70%)',
          }}
        />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono-v3 text-[9px] uppercase tracking-[.18em]" style={{ color: 'var(--mint)' }}>
            <span className="w-4 h-[1.5px] opacity-60" style={{ background: 'currentColor' }} />
            {code ? `Offer · ${code}` : 'Launch offer · first 100'}
          </div>

          <h1
            className="font-display font-extrabold text-[22px] leading-none tracking-[-.045em] mt-2"
            style={{ color: '#F4FFFB' }}
          >
            {isPercent ? (
              <>
                {discountValue.toFixed(0)}% OFF
                <em
                  className="block not-italic bg-clip-text text-transparent"
                  style={{ backgroundImage: 'linear-gradient(92deg, var(--mint), var(--cyan))' }}
                >
                  orders over ${minAmount.toFixed(0)} SGD
                </em>
              </>
            ) : (
              <>
                ${discountValue.toFixed(0)} OFF
                <em
                  className="block not-italic bg-clip-text text-transparent"
                  style={{ backgroundImage: 'linear-gradient(92deg, var(--mint), var(--cyan))' }}
                >
                  orders over ${minAmount.toFixed(0)} SGD
                </em>
              </>
            )}
          </h1>
        </div>

        <div
          role="button"
          tabIndex={0}
          aria-label="Hold the lamp to claim this offer"
          className={`lamp-zone relative grid place-items-center flex-none touch-none select-none ${holding ? 'rubbing' : ''} ${granted ? 'done' : ''}`}
          style={{ width: 84, height: 84, cursor: granted ? 'default' : 'grab' }}
          onPointerDown={start}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !grantedRef.current && !rafRef.current) start(e);
          }}
          onKeyUp={stop}
        >
          <div
            className="lamp-glow absolute rounded-full"
            style={{
              width: 72,
              height: 72,
              filter: 'blur(10px)',
              background: 'radial-gradient(circle, rgba(79,227,174,.55), rgba(46,125,240,.22) 55%, transparent 72%)',
            }}
          />
          <svg className="absolute pointer-events-none" width="76" height="76" viewBox="0 0 120 120" style={{ rotate: '-90deg' }} aria-hidden="true">
            <defs>
              <linearGradient id={ringGid} x1="0" y1="0" x2="120" y2="120">
                <stop offset="0" stopColor="#4FE3AE" />
                <stop offset="1" stopColor="#3EC8F5" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r="56" fill="none" strokeWidth={3} strokeLinecap="round" stroke="rgba(255,255,255,.14)" />
            <circle
              ref={ringRef}
              cx="60"
              cy="60"
              r="56"
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              stroke={`url(#${ringGid})`}
              strokeDasharray={CIRC}
              strokeDashoffset={CIRC}
            />
          </svg>
          <svg
            className="lamp-svg relative"
            width="64"
            height="64"
            viewBox="0 0 120 120"
            fill="none"
            style={{ transition: 'transform .28s cubic-bezier(.34,1.56,.64,1)', filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.45))' }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={metalId} x1="24" y1="52" x2="98" y2="98">
                <stop offset="0" stopColor="#9BFFDD" />
                <stop offset=".45" stopColor="#4FE3AE" />
                <stop offset="1" stopColor="#2E7DF0" />
              </linearGradient>
            </defs>
            <ellipse cx="60" cy="97" rx="33" ry="5" fill="#000" opacity=".3" />
            <path d="M28 78c0-11 14-19 32-19s32 8 32 19c0 8-9 13-32 13s-32-5-32-13Z" fill={`url(#${metalId})`} />
            <path d="M86 68l24-9-20 16" stroke={`url(#${metalId})`} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M50 59c0-6 4-10 10-10s10 4 10 10" stroke={`url(#${metalId})`} strokeWidth={7} strokeLinecap="round" />
            <path d="M22 82c-6 0-10-3-10-6s5-5 10-4" stroke={`url(#${metalId})`} strokeWidth={6} strokeLinecap="round" />
            <path d="M36 72c6-4 16-6 24-6" stroke="#F2FFFB" strokeWidth={3} strokeLinecap="round" opacity=".75" />
          </svg>
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              ref={(el) => (puffRefs.current[i] = el)}
              className="puff absolute rounded-full pointer-events-none"
              style={{
                left: '50%',
                top: '32%',
                width: 13,
                height: 13,
                background: 'rgba(214,255,240,.9)',
                boxShadow: '0 0 24px rgba(79,227,174,.75)',
                filter: 'blur(5px)',
                opacity: 0,
              }}
            />
          ))}
        </div>
      </div>

      <p className="relative mt-2.5 text-[11.5px] leading-snug font-medium" style={{ color: '#9CC3BD' }}>
        {promo.description
          ? promo.description
          : isPercent
          ? `Spend $${minAmount.toFixed(0)} or more and take ${discountValue.toFixed(0)}% off your whole order at checkout.`
          : `Fill your cart with $${minAmount.toFixed(0)} or more worth of your favourites and we will cover the extra $${discountValue.toFixed(0)} at checkout! You save $${discountValue.toFixed(0)}!`}
      </p>

      <div className="relative mt-3">
        <div className="flex items-baseline justify-between font-mono-v3 text-[11px] tracking-[.04em]">
          <span style={{ color: '#EAFBF5' }}>{usageCount} of {usageLimit} claimed</span>
          <span style={{ color: '#7FA6A0' }}>ends at cut-off</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,.12)' }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${claimedPct}%`,
              background: 'linear-gradient(90deg,var(--emerald),var(--mint) 45%,var(--cyan))',
              boxShadow: '0 0 16px rgba(79,227,174,.75)',
            }}
          />
        </div>
      </div>

      <div
        className="relative mt-2.5 flex items-center gap-2 text-[11.5px] font-semibold"
        style={{ color: granted ? 'var(--mint)' : '#9CC3BD' }}
      >
        <span
          className="w-6 h-6 rounded-[9px] grid place-items-center flex-none"
          style={{ background: 'rgba(255,255,255,.09)', border: '1px solid var(--line-d)' }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path d="M9 11V7a3 3 0 0 1 6 0v4" stroke={granted ? '#4FE3AE' : '#9CC3BD'} strokeWidth={2.2} strokeLinecap="round" />
            <rect x="5" y="11" width="14" height="9" rx="2.5" stroke={granted ? '#4FE3AE' : '#9CC3BD'} strokeWidth={2.2} />
          </svg>
        </span>
        <span>{hintText}</span>
      </div>
    </div>
  );
}

export function LampHero() {
  const [promos, setPromos] = useState<PromotionItem[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchPromos = () => {
      promotionsApi
        .getActive()
        .then((res) => {
          if (!cancelled) setPromos(normalizePromos(res));
        })
        .catch(() => {});
    };
    fetchPromos();
    const interval = setInterval(fetchPromos, 20000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  // Always render at least one card — falls back to the launch-offer defaults
  // if the promo fetch fails, matching the previous single-card behaviour.
  // No active coupon → render no banner at all (no placeholder offer).
  if (!promos.length) return null;
  const cards: PromotionItem[] = promos;
  const multi = cards.length > 1;

  const scrollToIdx = (i: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const next = ((i % cards.length) + cards.length) % cards.length;
    scroller.scrollTo({ left: scroller.clientWidth * next, behavior: 'smooth' });
    setActiveIdx(next);
  };

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const i = Math.round(scroller.scrollLeft / scroller.clientWidth);
    setActiveIdx(Math.max(0, Math.min(i, cards.length - 1)));
  };

  return (
    <section
      className="rise relative"
      style={{ margin: '12px 20px 0', borderRadius: 25, padding: '1.5px', overflow: 'hidden' }}
    >
      <div className="hero-rim" />
      <div
        className="relative rounded-[23.5px] overflow-hidden"
        style={{
          background: 'linear-gradient(150deg, rgba(6,60,50,.96), rgba(6,38,60,.97))',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.12)',
        }}
      >
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none' }}
        >
          {cards.map((promo, i) => (
            <div key={promo.code ?? `promo-${i}`} className="snap-center shrink-0 w-full">
              <LampCard promo={promo} />
            </div>
          ))}
        </div>

        {multi && (
          <div className="relative flex items-center justify-between px-4 pb-3 pt-0.5">
            <div className="flex items-center gap-1.5">
              {cards.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToIdx(i)}
                  aria-label={`View offer ${i + 1} of ${cards.length}`}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{
                    width: i === activeIdx ? 18 : 6,
                    background: i === activeIdx ? 'var(--mint)' : 'rgba(255,255,255,.25)',
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => scrollToIdx(activeIdx + 1)}
              className="inline-flex items-center gap-1 font-mono-v3 text-[10px] uppercase tracking-[.14em]"
              style={{ color: 'var(--mint)' }}
            >
              View more types
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
