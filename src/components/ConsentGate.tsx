import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError, userApi } from '@/lib/api';
import {
  CONSENT_REQUIRED_EVENT,
  CONSENT_VERSION,
  consumePendingConsent,
  hasConsent,
  recordConsent,
} from '@/lib/consent';

// Pages a user must be able to read before agreeing
const READABLE_PATHS = ['/terms', '/privacy'];

type Status = 'checking' | 'accepted' | 'required';

// Blocks the whole app for signed-in users until the server has a record of them agreeing to
// the current Terms & Privacy Policy (covers browsing, cart and placing orders).
export function ConsentGate() {
  const { user, isLoading, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>('checking');
  const [version, setVersion] = useState(CONSENT_VERSION);
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recheck, setRecheck] = useState(0);

  // Another part of the app (e.g. checkout got CONSENT_REQUIRED) can ask for a re-check
  useEffect(() => {
    const onRequired = () => setRecheck((n) => n + 1);
    window.addEventListener(CONSENT_REQUIRED_EVENT, onRequired);
    return () => window.removeEventListener(CONSENT_REQUIRED_EVENT, onRequired);
  }, []);

  useEffect(() => {
    if (!user) {
      setStatus('checking');
      return;
    }
    let cancelled = false;
    const sub = user.sub;

    const check = async () => {
      try {
        const profile = await userApi.getProfile();
        if (cancelled) return;
        const current = profile.currentConsentVersion || CONSENT_VERSION;
        setVersion(current);

        if (profile.consentRequired === undefined) {
          // Backend predates server-side consent: fall back to the browser copy
          setStatus(hasConsent(sub) ? 'accepted' : 'required');
        } else if (profile.consentRequired === false) {
          recordConsent(sub, current);
          setStatus('accepted');
        } else if (consumePendingConsent(user.email)) {
          // They ticked the box on the sign-up form: record it now that we're signed in
          await userApi.acceptConsent(current);
          if (cancelled) return;
          recordConsent(sub, current);
          setStatus('accepted');
        } else {
          setStatus('required');
        }
      } catch (err) {
        console.error('Consent check failed:', err);
        if (cancelled) return;
        // Server unreachable: don't lock out someone who already agreed on this device
        setStatus(hasConsent(sub) ? 'accepted' : 'required');
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [user?.sub, recheck]);

  if (isLoading || !user || READABLE_PATHS.includes(location.pathname)) return null;

  // Hold the app back while the server check runs, unless this device already has the agreement cached
  if (status === 'checking' && !hasConsent(user.sub)) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center" style={{ background: 'var(--sheet)' }}>
        <Loader2 className="w-6 h-6 animate-spin text-[#0FB981]" />
      </div>
    );
  }
  if (status !== 'required') return null;

  const accept = async () => {
    setSubmitting(true);
    try {
      await userApi.acceptConsent(version);
      recordConsent(user.sub, version);
      setStatus('accepted');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'CONSENT_VERSION_MISMATCH') {
        // Terms were updated while this screen was open — pick up the new version
        toast.error('Our terms were just updated. Please review and agree again.');
        const latest = (err.body as { currentVersion?: string } | undefined)?.currentVersion;
        if (latest) setVersion(latest);
        setChecked(false);
      } else {
        console.error('Failed to record consent:', err);
        toast.error('Could not save your agreement. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const decline = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto" style={{ background: 'var(--sheet)' }}>
      <div className="v3-card w-full max-w-md p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
            <ShieldCheck className="w-5 h-5 text-[#0FB981]" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-[#07302A]">Before you continue</h2>
            <p className="text-xs text-[#6D8F89]">Hi {user.name?.split(' ')[0] || 'there'}, please review our policies</p>
          </div>
        </div>

        <p className="text-sm text-[#07302A] leading-relaxed">
          To use Saaga Online and place orders, you need to agree to our Terms of Service and Privacy Policy. They explain how
          orders, payments and delivery work, and what personal information we collect and why.
        </p>

        <div className="flex gap-4 text-sm">
          <Link to="/terms" className="text-[#0FB981] underline font-medium">Terms of Service</Link>
          <Link to="/privacy" className="text-[#0FB981] underline font-medium">Privacy Policy</Link>
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 w-5 h-5 accent-[#0FB981] flex-shrink-0"
          />
          <span className="text-sm text-[#07302A]">I have read and agree to the Terms of Service and Privacy Policy.</span>
        </label>

        <div className="space-y-2">
          <Button size="xl" className="w-full" disabled={!checked || submitting} onClick={accept}>
            {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Agree & Continue'}
          </Button>
          <button onClick={decline} disabled={submitting} className="w-full text-sm text-[#6D8F89] hover:text-[#07302A] py-2">
            Decline &amp; sign out
          </button>
        </div>
      </div>
    </div>
  );
}
