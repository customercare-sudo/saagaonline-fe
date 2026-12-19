import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { rewardsApi } from '@/lib/rewardsApi';
import {
  clearStoredReferralCode,
  getStoredReferralCode,
  REFERRAL_REASONS,
  storeReferralCode,
} from '@/lib/referral';

// 1) Remembers an invite code from a shared link (?ref=CODE) on whatever page the visitor lands.
// 2) Once they're signed in, sends it to the server (accepted once only) and tells them the result.
export function ReferralHandler() {
  const { isAuthenticated } = useAuth();
  const { search } = useLocation();

  useEffect(() => {
    storeReferralCode(new URLSearchParams(search).get('ref'));
  }, [search]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const code = getStoredReferralCode();
    if (!code) return;

    let cancelled = false;
    rewardsApi
      .applyReferral(code)
      .then((res) => {
        if (cancelled) return;
        clearStoredReferralCode();
        toast.success(
          `Invite code applied! You'll get ${res.refereePoints} points after your first order of S$${res.minFirstOrderSpend}+ is delivered.`,
          { duration: 8000 }
        );
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.code === 'REFERRAL_NOT_ELIGIBLE') {
          clearStoredReferralCode();
          const reason = (err.body as { reason?: string } | undefined)?.reason || '';
          // Already having used a code means it worked earlier — nothing to tell them
          if (reason !== 'ALREADY_REFERRED') toast.error(REFERRAL_REASONS[reason] || 'This invite code can’t be used.');
        } else if (err instanceof ApiError && err.code === 'REFERRAL_DISABLED') {
          // Invites are paused: keep the code and try again on a later visit
        } else {
          console.error('Could not apply invite code:', err);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  return null;
}
