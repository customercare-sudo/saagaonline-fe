import { useCallback, useEffect, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import {
  Award,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Gift,
  Loader2,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Ticket,
  Users,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { SpinWheel } from '@/components/SpinWheel';
import { InviteCard } from '@/components/InviteCard';
import { MIN_ORDER_AMOUNT } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import {
  ENTRY_LABELS,
  REDEMPTION_AVAILABLE,
  rewardsApi,
  type PointsEntry,
  type PointsEntryType,
  type PointsResponse,
  type SpinResult,
} from '@/lib/rewardsApi';

const ENTRY_ICONS: Partial<Record<PointsEntryType, typeof Award>> = {
  earn: ShoppingBag,
  reversal: RotateCcw,
  referral_referrer: Users,
  referral_referee: Gift,
  redeem: Ticket,
  spin_reward: Sparkles,
  expire: Clock,
};

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const controls = animate(0, target, { duration: 1.1, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [target]);
  return value;
}

const money = (n: number) => `S$${Number.isInteger(n) ? n : n.toFixed(2)}`;

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-2xl bg-[#0FB981]/10 ${className}`} />;
}

export default function RewardsPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState<PointsResponse | null>(null);
  const [history, setHistory] = useState<PointsEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await rewardsApi.get({ limit: 20 });
      setData(res);
      setHistory(res.history || []);
      setCursor(res.nextCursor || null);
    } catch (err) {
      console.error('Failed to load rewards:', err);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
    else setLoading(false);
  }, [isAuthenticated, load]);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const res = await rewardsApi.get({ limit: 20, cursor });
      setHistory((h) => [...h, ...(res.history || [])]);
      setCursor(res.nextCursor || null);
    } catch {
      toast.error('Could not load more activity.');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSpin = () => rewardsApi.spin();

  const handleWon = (res: SpinResult) => {
    // Show the new balance now; the spin entry appears in history after a quick refresh.
    setData((d) =>
      d
        ? {
            ...d,
            balance: res.balance,
            spin: d.spin
              ? { ...d.spin, available: false, nextAvailableAt: res.nextAvailableAt, lastSpin: { points: res.result.points, spunAt: new Date().toISOString() } }
              : d.spin,
          }
        : d
    );
    rewardsApi
      .get({ limit: 20 })
      .then((fresh) => {
        setData(fresh);
        setHistory(fresh.history || []);
        setCursor(fresh.nextCursor || null);
      })
      .catch(() => {});
  };

  const balance = data?.balance ?? 0;
  const shownBalance = useCountUp(balance);
  const program = data?.program;
  const block = program?.blockPoints || 100;
  const blockValue = program?.blockValue || 10;
  const redeemableValue = Math.floor(balance / block) * blockValue;
  const intoBlock = balance % block;
  const toNext = block - intoBlock;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Rewards" showBack />
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}>
            <Award className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Earn points on every order</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">Sign in to see your points, spin the monthly wheel and invite friends.</p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Rewards" showBack />

      {loading ? (
        <div className="px-4 mt-4 space-y-4">
          <Skeleton className="h-44" />
          <Skeleton className="h-96" />
          <Skeleton className="h-40" />
        </div>
      ) : failed || !data || !program ? (
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <p className="text-[#6D8F89] text-sm mb-4">We couldn't load your rewards right now.</p>
          <Button variant="outline" onClick={load}>Try again</Button>
        </div>
      ) : (
        <div className="px-4 mt-4 space-y-4">
          {/* Balance hero */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-3xl p-5 text-white"
            style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 18px 30px -18px rgba(6,39,74,.9)' }}
          >
            <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -right-2 top-16 w-20 h-20 rounded-full bg-[#F5B83D]/20" aria-hidden />
            <p className="text-[11px] tracking-[.14em] uppercase text-[#8FB6B0] font-mono-v3">Your points</p>
            <div className="flex items-end gap-2 mt-1">
              <span className="font-display font-extrabold text-5xl tracking-tight tabular-nums">{shownBalance.toLocaleString()}</span>
              <span className="mb-1.5 text-sm text-[#8FB6B0]">pts</span>
            </div>
            <p className="text-sm mt-1 text-white/90">
              {redeemableValue > 0 ? <>Worth <strong>{money(redeemableValue)}</strong> off your order</> : <>Earn {block} points to unlock {money(blockValue)} off</>}
            </p>

            <div className="mt-4">
              <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#F5B83D]"
                  initial={{ width: 0 }}
                  animate={{ width: `${(intoBlock / block) * 100}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </div>
              <div className="flex justify-between text-[11px] mt-1.5 text-[#8FB6B0]">
                <span>{toNext} pts to your next {money(blockValue)}</span>
                <span>{data.lifetimeEarned.toLocaleString()} earned all-time</span>
              </div>
            </div>
          </motion.section>

          {!program.enabled && (
            <div className="rounded-2xl p-3 text-xs flex items-start gap-2" style={{ background: 'rgba(245,184,61,.12)', border: '1px solid rgba(245,184,61,.35)', color: '#7A5A10' }}>
              <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>Points on orders are launching soon. Your balance and spin will be ready when they do.</span>
            </div>
          )}

          {/* Monthly spin */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <SpinWheel spin={data.spin} onSpin={handleSpin} onWon={handleWon} />
          </motion.div>

          {/* Invite */}
          <InviteCard data={data} onApplied={() => load()} />

          {/* How it works */}
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="v3-card p-5">
            <h3 className="font-display font-semibold text-base text-[#07302A] mb-3">How it works</h3>
            <ul className="space-y-3 text-sm text-[#07302A]">
              <li className="flex gap-3">
                <ShoppingBag className="w-5 h-5 text-[#0FB981] flex-shrink-0" />
                <span>Earn points on every order, added once it's delivered.</span>
              </li>
              <li className="flex gap-3">
                <Sparkles className="w-5 h-5 text-[#F5B83D] flex-shrink-0" />
                <span>Spin the wheel once a month for bonus points.</span>
              </li>
              {data.referral?.enabled && (
                <li className="flex gap-3">
                  <Users className="w-5 h-5 text-[#0FB981] flex-shrink-0" />
                  <span>
                    Invite friends: when their first order of {money(MIN_ORDER_AMOUNT)}+ is delivered you earn {program.referrerPoints} points and they earn {program.refereePoints}.
                  </span>
                </li>
              )}
              <li className="flex gap-3">
                <Ticket className="w-5 h-5 text-[#1B5E9B] flex-shrink-0" />
                <span>
                  {block} points = {money(blockValue)} off, up to {program.maxPercentOfOrder}% of an order
                  {program.stackWithCoupons ? '.' : ', not combined with coupons.'}{' '}
                  {!REDEMPTION_AVAILABLE && <em className="text-[#6D8F89]">Using points at checkout is coming soon.</em>}
                </span>
              </li>
            </ul>
          </motion.section>

          {/* History */}
          <section>
            <h3 className="font-display font-semibold text-base text-[#07302A] mb-2 px-1">Activity</h3>
            {history.length === 0 ? (
              <div className="v3-card p-6 text-center text-sm text-[#6D8F89]">No points activity yet. Your first order or spin will show up here.</div>
            ) : (
              <div className="v3-card overflow-hidden">
                {history.map((e) => {
                  const Icon = ENTRY_ICONS[e.type] || Award;
                  const positive = e.points > 0;
                  return (
                    <div key={e.entryId + e.createdAt} className="flex items-center gap-3 p-4 border-b border-[rgba(7,48,42,.07)] last:border-b-0">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: positive ? 'rgba(15,185,129,.1)' : 'rgba(220,38,38,.08)' }}>
                        <Icon className={`w-5 h-5 ${positive ? 'text-[#0FB981]' : 'text-red-500'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-[#07302A] truncate">{ENTRY_LABELS[e.type] || 'Points'}</p>
                        <p className="text-xs text-[#6D8F89] truncate">
                          {format(parseISO(e.createdAt), 'd MMM yyyy')}
                          {e.note ? ` · ${e.note}` : ''}
                        </p>
                      </div>
                      <div className={`flex items-center gap-0.5 font-mono-v3 font-bold text-sm tabular-nums ${positive ? 'text-[#0B6E52]' : 'text-red-500'}`}>
                        {positive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        {positive ? '+' : ''}
                        {e.points}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {cursor && (
              <Button variant="outline" className="w-full mt-3" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Load more'}
              </Button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
