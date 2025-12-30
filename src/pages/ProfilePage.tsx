import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, MapPin, Package, CreditCard, HelpCircle, LogOut, ChevronRight, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { userApi, UserProfile } from '@/lib/api';

const menuItems = [
  { icon: MapPin, label: 'My Addresses', path: '/addresses' },
  { icon: Package, label: 'My Orders', path: '/orders' },
  { icon: CreditCard, label: 'Payment Methods', path: '/payment-methods' },
  { icon: HelpCircle, label: 'Help & Support', path: '/support' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      loadProfile();
    } else {
      setIsLoading(false);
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
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Profile" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full gradient-primary flex items-center justify-center mb-4">
            <User className="w-10 h-10 text-primary-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Welcome to Saaga</h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-6">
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
    <div className="min-h-screen bg-background pb-24">
      <PageHeader title="Profile" />

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-4 mt-4 p-6 bg-card rounded-2xl shadow-card"
      >
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center">
            <span className="text-2xl font-bold text-primary-foreground">
              {(profile?.name || user?.name || 'U').charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg truncate">{profile?.name || user?.name || 'User'}</h2>
            <p className="text-sm text-muted-foreground truncate">{profile?.email || user?.email}</p>
            {profile?.phone && (
              <p className="text-sm text-muted-foreground">{profile.phone}</p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={() => navigate('/profile/edit')}>
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </motion.div>

      {/* Menu Items */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="mx-4 mt-4 bg-card rounded-2xl shadow-card overflow-hidden"
      >
        {menuItems.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="w-full flex items-center gap-4 p-4 hover:bg-secondary/50 transition-colors border-b border-border last:border-b-0"
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <span className="flex-1 text-left font-medium">{item.label}</span>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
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
      <p className="text-center text-xs text-muted-foreground mt-8">
        Version 1.0.0
      </p>
    </div>
  );
}
