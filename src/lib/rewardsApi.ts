import { rewardsClient } from './api';

// Checkout redemption isn't built in the rewards backend yet (points are earned and shown, but
// can't be spent). Flip this once an endpoint exists so the page stops saying "coming soon".
export const REDEMPTION_AVAILABLE = false;

export type PointsEntryType =
  | 'earn'
  | 'reversal'
  | 'referral_referrer'
  | 'referral_referee'
  | 'redeem'
  | 'hold'
  | 'release'
  | 'expire'
  | 'adjust'
  | 'spin_reward';

export interface PointsEntry {
  entryId: string;
  type: PointsEntryType;
  points: number;
  orderId?: string;
  note?: string;
  createdAt: string;
}

export interface PointsProgram {
  enabled: boolean;
  blockPoints: number;
  blockValue: number;
  maxPercentOfOrder: number;
  stackWithCoupons: boolean;
  referralEnabled: boolean;
  referrerPoints: number;
  refereePoints: number;
}

// --- Monthly spin ---
// GET /points includes `spin`; POST /points/spin awards one prize chosen ON THE SERVER and
// allows one spin per calendar month (Singapore time). The wheel only animates to the
// segment the server returns. Errors: 409 SPIN_ALREADY_USED, 403 SPIN_DISABLED.
export interface SpinSegment {
  label: string;
  points: number;
  value: number; // S$ worth of the points
}

export interface SpinState {
  enabled: boolean;
  segments: SpinSegment[];
  available: boolean;
  nextAvailableAt: string | null; // set once this month's spin is used
  lastSpin: { points: number; spunAt: string } | null;
}

export interface SpinResult {
  result: SpinSegment & { segmentIndex: number };
  balance: number;
  nextAvailableAt: string;
}

export interface PointsResponse {
  balance: number;
  lifetimeEarned: number;
  history: PointsEntry[];
  nextCursor: string | null;
  program: PointsProgram;
  spin?: SpinState;
  referralCode?: string | null; // null while referrals are switched off
  referral?: ReferralState;
}

export interface ReferralState {
  enabled: boolean;
  invited: number; // friends who entered this customer's code
  rewarded: number; // friends whose first order earned both of you points
  pointsEarned: number;
  applied: boolean; // this customer has already entered someone's code
}

export interface ReferralApplyResult {
  applied: true;
  refereePoints: number;
  minFirstOrderSpend: number;
}

export const rewardsApi = {
  get: (opts?: { limit?: number; cursor?: string | null }) => {
    const params = new URLSearchParams();
    if (opts?.limit) params.set('limit', String(opts.limit));
    if (opts?.cursor) params.set('cursor', opts.cursor);
    const qs = params.toString();
    return rewardsClient.get<PointsResponse>(`/points${qs ? `?${qs}` : ''}`, true);
  },
  spin: () => rewardsClient.post<SpinResult>('/points/spin', {}),
  // Errors: 403 REFERRAL_DISABLED; REFERRAL_NOT_ELIGIBLE with body.reason (see REFERRAL_REASONS)
  applyReferral: (code: string) => rewardsClient.post<ReferralApplyResult>('/points/referral/apply', { code }),
};

export const ENTRY_LABELS: Record<PointsEntryType, string> = {
  earn: 'Points earned',
  reversal: 'Points returned',
  referral_referrer: 'Invite reward',
  referral_referee: 'Welcome bonus',
  redeem: 'Points used',
  hold: 'Points on hold',
  release: 'Points released',
  expire: 'Points expired',
  adjust: 'Adjustment',
  spin_reward: 'Lucky spin',
};
