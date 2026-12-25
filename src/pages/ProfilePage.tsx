import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, MapPin, Package, CreditCard, HelpCircle, LogOut, ChevronRight, Settings, Heart, Star, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { userApi, reviewsApi, UserProfile, AppReview } from '@/lib/api';
import { rewardsApi } from '@/lib/rewardsApi';

const menuItems = [
  { icon: Heart, label: 'My Wishlist', path: '/wishlist' },
  { icon: MapPin, label: 'My Addresses', path: '/addresses' },
  { icon: Package, label: 'My Orders', path: '/orders' },
  { icon: CreditCard, label: 'Payment Methods', path: '/payment-methods' },
  { icon: HelpCircle, label: 'Help & Support', path: '/support' },
  { icon: Star, label: 'Rate the App', path: '/review' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [points, setPoints] = useState<number | null>(null);
  const [myReview, setMyReview] = useState<AppReview | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadProfile();
      // Balance for the Rewards card; the card still works if the rewards service is unreachable
      rewardsApi.get({ limit: 1 }).then((r) => setPoints(r.balance)).catch(() => {});
      // Load saved review so the menu row reflects the user's submission
      reviewsApi.getMine().then((r) => setMyReview(r.review || null)).catch(() => {});
    } else {
      setIsLoading(false);
      setMyReview(null);
    }
  }, [isAuthenticated]);

  const loadProfile = async () => {
    try {
      const data = await userApi.getProfile();
      setProfile(data);
    } catch (error) {
      console.error('Failed to load profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = () => {
    signOut();
    navigate('/');
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Profile" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}>
            <User className="w-10 h-10 text-white" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Welcome to Saaga</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Sign in to access your profile, orders, and saved addresses.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => navigate('/auth?mode=signup')}>
              Create Account
            </Button>
            <Button onClick={() => navigate('/auth')}>Sign In</Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Profile" />

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="v3-card mx-4 mt-4 p-6"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}>
            <span className="text-2xl font-bold text-white">
              {(profile?.name || user?.name || 'U').charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display font-bold text-lg truncate text-[#07302A]">{profile?.name || user?.name || 'User'}</h2>
            <p className="text-sm text-[#6D8F89] truncate">{profile?.email || user?.email}</p>
            {profile?.phone && (
              <p className="text-sm text-[#6D8F89]">{profile.phone}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate('/profile/edit')}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </motion.div>

      {/* Rewards */}
      <motion.button
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        onClick={() => navigate('/rewards')}
        className="mx-4 mt-4 w-[calc(100%-2rem)] flex items-center gap-4 rounded-2xl p-4 text-left text-white"
        style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 12px 22px -14px rgba(6,39,74,.9)' }}
      >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-white/15">
          <Sparkles className="w-5 h-5 text-[#F5B83D]" />
        </div>
        <div className="flex-1">
          <p className="font-display font-semibold">Rewards</p>
          <p className="text-xs text-[#8FB6B0]">Earn points · monthly lucky spin</p>
        </div>
        {points !== null && (
          <span className="font-mono-v3 font-bold text-sm px-2.5 py-1 rounded-full bg-white/15 tabular-nums">{points.toLocaleString()} pts</span>
        )}
        <ChevronRight className="w-5 h-5 text-white/70" />
      </motion.button>

      {/* Menu Items */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="v3-card mx-4 mt-4 overflow-hidden"
      >
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isReviewRow = item.path === '/review';
          const hasReview = isReviewRow && !!myReview;
          const reviewComment = myReview?.comment?.trim();
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="w-full flex items-center gap-4 p-4 hover:bg-[#0FB981]/5 transition-colors border-b border-[rgba(7,48,42,.07)] last:border-b-0"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-none" style={{ background: 'rgba(15,185,129,.1)' }}>
                <Icon className="w-5 h-5 text-[#0FB981]" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <span className="block font-medium text-[#07302A]">
                  {hasReview ? 'Your Review' : item.label}
                </span>
                {hasReview && (
                  <span className="block text-xs text-[#6D8F89] truncate mt-0.5">
                    {reviewComment ? `“${reviewComment}”` : 'Tap to edit your review'}
                  </span>
                )}
              </div>
              {hasReview && myReview && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5B301]/15 px-2 py-0.5 font-mono-v3 text-[11px] font-bold text-[#9A6E00] flex-none">
                  <Star className="w-3 h-3 text-[#F5B301]" fill="currentColor" aria-hidden="true" />
                  {myReview.rating}
                </span>
              )}
              <ChevronRight className="w-5 h-5 text-[#6D8F89] flex-none" />
            </button>
          );
        })}
      </motion.div>

      {/* Sign Out */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="mx-4 mt-4"
      >
        <Button
          variant="outline"
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
          onClick={handleSignOut}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Sign Out
        </Button>
      </motion.div>

      {/* App Version */}
      <p className="text-center text-xs text-[#6D8F89] mt-8">
        Version 1.0.0
      </p>
    </div>
  );
}
