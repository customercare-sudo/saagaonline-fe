import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Gift, Loader2, Share2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { MIN_ORDER_AMOUNT } from '@/lib/constants';
import { inviteLink, normalizeReferralCode, REFERRAL_REASONS } from '@/lib/referral';
import { rewardsApi, type PointsResponse } from '@/lib/rewardsApi';

interface InviteCardProps {
  data: PointsResponse;
  onApplied: () => void;
}

export function InviteCard({ data, onApplied }: InviteCardProps) {
  const { program, referral, referralCode } = data;
  const [showEntry, setShowEntry] = useState(false);
  const [entered, setEntered] = useState('');
  const [applying, setApplying] = useState(false);

  // Hidden entirely while the backend has invites switched off (it sends no code then)
  if (!referral?.enabled || !referralCode) return null;

  const shareText = `Join me on Saaga Online! Use my invite code ${referralCode} and we both earn rewards.`;

  const share = async () => {
    const url = inviteLink(referralCode);
    try {
      if (navigator.share) await navigator.share({ title: 'Saaga Online', text: shareText, url });
      else {
        await navigator.clipboard.writeText(`${shareText} ${url}`);
        toast.success('Invite link copied');
      }
    } catch {
      /* share sheet dismissed */
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      toast.success('Code copied');
    } catch {
      toast.error('Could not copy. Long-press the code to copy it.');
    }
  };

  const applyCode = async () => {
    const code = normalizeReferralCode(entered);
    if (!code) {
      toast.error('That invite code doesn’t look right.');
      return;
    }
    setApplying(true);
    try {
      const res = await rewardsApi.applyReferral(code);
      toast.success(`Invite code applied! You'll get ${res.refereePoints} points after your first order of S$${res.minFirstOrderSpend}+ is delivered.`, { duration: 8000 });
      setShowEntry(false);
      setEntered('');
      onApplied();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'REFERRAL_NOT_ELIGIBLE') {
        const reason = (err.body as { reason?: string } | undefined)?.reason || '';
        toast.error(REFERRAL_REASONS[reason] || 'This invite code can’t be used.');
        if (reason === 'ALREADY_REFERRED' || reason === 'ALREADY_HAS_ORDER') onApplied();
      } else if (err instanceof ApiError && err.code === 'REFERRAL_DISABLED') {
        toast.info('Invite codes are paused right now.');
      } else {
        console.error('Apply invite code failed:', err);
        toast.error('Could not apply the code. Please try again.');
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }} className="v3-card p-5">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(15,185,129,.1)' }}>
          <Users className="w-5 h-5 text-[#0FB981]" />
        </div>
        <div className="flex-1">
          <h3 className="font-display font-semibold text-base text-[#07302A]">Invite friends, earn together</h3>
          <p className="text-sm text-[#6D8F89] mt-0.5">
            You get <strong className="text-[#07302A]">{program.referrerPoints} pts</strong> and your friend gets{' '}
            <strong className="text-[#07302A]">{program.refereePoints} pts</strong> once their first order of S${MIN_ORDER_AMOUNT}+ is delivered.
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="flex-1 rounded-xl border border-dashed border-[#0FB981]/50 px-4 py-2.5 text-center font-mono-v3 font-semibold tracking-[.25em] text-[#07302A] select-all">
          {referralCode}
        </div>
        <Button variant="outline" size="icon" aria-label="Copy code" onClick={copyCode}>
          <Copy className="w-4 h-4" />
        </Button>
        <Button size="icon" aria-label="Share invite link" onClick={share}>
          <Share2 className="w-4 h-4" />
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { label: 'Invited', value: referral.invited },
          { label: 'Rewarded', value: referral.rewarded },
          { label: 'Points earned', value: referral.pointsEarned },
        ].map((s) => (
          <div key={s.label} className="rounded-xl py-2.5" style={{ background: 'rgba(15,185,129,.07)' }}>
            <div className="font-display font-bold text-lg text-[#07302A] tabular-nums">{s.value.toLocaleString()}</div>
            <div className="text-[10.5px] text-[#6D8F89]">{s.label}</div>
          </div>
        ))}
      </div>

      {!referral.applied && (
        <div className="mt-4 pt-4 border-t border-[rgba(7,48,42,.07)]">
          {!showEntry ? (
            <button onClick={() => setShowEntry(true)} className="flex items-center gap-2 text-sm font-medium text-[#0B6E52]">
              <Gift className="w-4 h-4" /> Got an invite code from a friend?
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                value={entered}
                onChange={(e) => setEntered(e.target.value.toUpperCase())}
                placeholder="Enter code"
                maxLength={12}
                autoCapitalize="characters"
                className="font-mono-v3 tracking-widest"
                aria-label="Invite code"
              />
              <Button onClick={applyCode} disabled={applying || !entered.trim()}>
                {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Apply'}
              </Button>
            </div>
          )}
        </div>
      )}
    </motion.section>
  );
}
