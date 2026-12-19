import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { setPendingConsent } from '@/lib/consent';
import { getStoredReferralCode, normalizeReferralCode, storeReferralCode } from '@/lib/referral';
import { Eye, EyeOff, Mail, Lock, User, Phone, KeyRound, Gift } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { authService } from '@/lib/auth';
import { toast } from 'sonner';
import logo from '@/assets/logo.jpg';

type AuthMode = 'signin' | 'signup' | 'confirm' | 'forgot' | 'resetPassword';

export default function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const { signIn, signUp, confirmSignUp } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  // Pre-filled when the visitor arrived through a friend's invite link (?ref=CODE)
  const [inviteCode, setInviteCode] = useState(() => normalizeReferralCode(searchParams.get('ref')) || getStoredReferralCode() || '');
  const [confirmCode, setConfirmCode] = useState('');
  const [resetCode, setResetCode] = useState('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsLoading(true);
    try {
      await signIn(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (error: any) {
      const message = error.message || 'Failed to sign in';
      if (message.includes('not confirmed')) {
        setPendingEmail(email);
        setMode('confirm');
        toast.error('Please confirm your email first');
      } else {
        toast.error(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    if (!agreedToTerms) {
      toast.error('Please agree to the Terms of Service and Privacy Policy');
      return;
    }

    if (inviteCode.trim() && !normalizeReferralCode(inviteCode)) {
      toast.error('That invite code doesn’t look right. Check it or leave it blank.');
      return;
    }

    setIsLoading(true);
    try {
      setPendingConsent(email);
      // Sent to the server once they're signed in (see ReferralHandler)
      storeReferralCode(inviteCode);
      const userConfirmed = await signUp(email, password, name, phone || undefined);
      if (userConfirmed) {
        // No email verification required — sign the new account straight in.
        await signIn(email, password);
        toast.success('Account created! Welcome to Saaga Online.');
        navigate('/');
        return;
      }
      setPendingEmail(email);
      setMode('confirm');
      toast.success('Check your email for confirmation code');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmCode) {
      toast.error('Please enter the confirmation code');
      return;
    }

    setIsLoading(true);
    try {
      await confirmSignUp(pendingEmail, confirmCode);
      toast.success('Email confirmed! Please sign in.');
      setMode('signin');
      setEmail(pendingEmail);
      setPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Invalid confirmation code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingEmail) return;
    setIsLoading(true);
    try {
      await authService.resendConfirmationCode(pendingEmail);
      toast.success('Confirmation code resent!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to resend code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setIsLoading(true);
    try {
      await authService.forgotPassword(email);
      setPendingEmail(email);
      setMode('resetPassword');
      toast.success('Password reset code sent to your email');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send reset code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetCode || !newPassword) {
      toast.error('Please fill in all fields');
      return;
    }

    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    setIsLoading(true);
    try {
      await authService.confirmPassword(pendingEmail, resetCode, newPassword);
      toast.success('Password reset successful! Please sign in.');
      setMode('signin');
      setEmail(pendingEmail);
      setPassword('');
      setResetCode('');
      setNewPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'signin': return 'Welcome Back';
      case 'signup': return 'Create Account';
      case 'confirm': return 'Confirm Email';
      case 'forgot': return 'Forgot Password';
      case 'resetPassword': return 'Reset Password';
    }
  };

  const getSubtitle = () => {
    switch (mode) {
      case 'signin': return 'Sign in to continue shopping';
      case 'signup': return 'Join Saaga Online today';
      case 'confirm': return 'Enter the code sent to your email';
      case 'forgot': return 'We\'ll send you a reset code';
      case 'resetPassword': return 'Enter the code and your new password';
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--sheet)' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-12 pb-8 px-6 text-center v3-header"
      >
        <motion.img
          src={logo}
          alt="Saaga Online"
          className="w-20 h-20 rounded-2xl object-contain bg-white mx-auto mb-4 shadow-glow"
          whileHover={{ scale: 1.05 }}
        />
        <h1 className="text-2xl font-display font-bold mb-1 text-white">{getTitle()}</h1>
        <p className="text-white/70">{getSubtitle()}</p>
      </motion.div>

      {/* Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex-1 px-6 py-8"
      >
        {mode === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#07302A]">Email</Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-12"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#07302A]">Password</Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6D8F89] hover:text-[#07302A]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-sm text-[#0FB981] font-medium hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" size="xl" className="w-full" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>

            <p className="text-center text-sm text-[#6D8F89]">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Sign Up
              </button>
            </p>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-[#07302A]">Full Name</Label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-12"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#07302A]">Email</Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-12"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-[#07302A]">Phone (Optional)</Label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+65 1234 5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-12"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#07302A]">Password</Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6D8F89] hover:text-[#07302A]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-[#6D8F89]">Must be at least 8 characters</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="inviteCode" className="text-[#07302A]">Invite Code (Optional)</Label>
              <div className="relative">
                <Gift className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="inviteCode"
                  type="text"
                  placeholder="Got a code from a friend?"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  maxLength={12}
                  autoCapitalize="characters"
                  className="pl-12 font-mono-v3 tracking-widest"
                />
              </div>
              {inviteCode && <p className="text-xs text-[#0B6E52]">You and your friend both earn points after your first order.</p>}
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 w-5 h-5 accent-[#0FB981] flex-shrink-0"
              />
              <span className="text-sm text-[#07302A]">
                I agree to the{' '}
                <Link to="/terms" className="text-[#0FB981] underline">Terms of Service</Link> and{' '}
                <Link to="/privacy" className="text-[#0FB981] underline">Privacy Policy</Link>
              </span>
            </label>

            <Button type="submit" size="xl" className="w-full" disabled={isLoading || !agreedToTerms}>
              {isLoading ? 'Creating account...' : 'Create Account'}
            </Button>

            <p className="text-center text-sm text-[#6D8F89]">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {mode === 'confirm' && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <p className="text-center text-sm text-[#6D8F89] mb-6">
              We've sent a confirmation code to <strong>{pendingEmail}</strong>
            </p>

            <div className="space-y-2">
              <Label htmlFor="code" className="text-[#07302A]">Confirmation Code</Label>
              <Input
                id="code"
                type="text"
                placeholder="Enter 6-digit code"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                className="text-center text-2xl tracking-widest"
                maxLength={6}
              />
            </div>

            <Button type="submit" size="xl" className="w-full" disabled={isLoading}>
              {isLoading ? 'Confirming...' : 'Confirm Email'}
            </Button>

            <p className="text-center text-sm text-[#6D8F89]">
              Didn't receive the code?{' '}
              <button 
                type="button" 
                onClick={handleResendCode}
                disabled={isLoading}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Resend
              </button>
            </p>

            <p className="text-center text-sm text-[#6D8F89]">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </p>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#07302A]">Email</Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-12"
                />
              </div>
            </div>

            <Button type="submit" size="xl" className="w-full" disabled={isLoading}>
              {isLoading ? 'Sending...' : 'Send Reset Code'}
            </Button>

            <p className="text-center text-sm text-[#6D8F89]">
              Remember your password?{' '}
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Sign In
              </button>
            </p>
          </form>
        )}

        {mode === 'resetPassword' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-center text-sm text-[#6D8F89] mb-6">
              We've sent a reset code to <strong>{pendingEmail}</strong>
            </p>

            <div className="space-y-2">
              <Label htmlFor="resetCode" className="text-[#07302A]">Reset Code</Label>
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="resetCode"
                  type="text"
                  placeholder="Enter reset code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="pl-12 text-center tracking-widest"
                  maxLength={6}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-[#07302A]">New Password</Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
                <Input
                  id="newPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pl-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6D8F89] hover:text-[#07302A]"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-[#6D8F89]">Must be at least 8 characters</p>
            </div>

            <Button type="submit" size="xl" className="w-full" disabled={isLoading}>
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </Button>

            <p className="text-center text-sm text-[#6D8F89]">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="text-[#0FB981] font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </p>
          </form>
        )}
      </motion.div>

      {/* Skip for now */}
      <div className="p-6 pt-0">
        <button
          onClick={() => navigate('/')}
          className="w-full text-center text-sm text-[#6D8F89] hover:text-foreground"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
