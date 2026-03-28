import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { MailX, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

type Status = 'loading' | 'valid' | 'already' | 'invalid' | 'success' | 'error';

export default function UnsubscribePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<Status>('loading');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) { setStatus('invalid'); return; }

    const validate = async () => {
      try {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${token}`;
        const res = await fetch(url, {
          headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        });
        const data = await res.json();
        if (!res.ok) { setStatus('invalid'); return; }
        setStatus(data.valid ? 'valid' : 'already');
      } catch { setStatus('error'); }
    };
    validate();
  }, [token]);

  const handleUnsubscribe = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('handle-email-unsubscribe', {
        body: { token },
      });
      if (error) throw error;
      setStatus(data?.success ? 'success' : 'already');
    } catch { setStatus('error'); }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-card p-8 max-w-md w-full text-center space-y-4">
        {status === 'loading' && <Loader2 className="w-10 h-10 mx-auto animate-spin text-muted-foreground" />}

        {status === 'valid' && (
          <>
            <MailX className="w-12 h-12 mx-auto text-primary" />
            <h1 className="text-xl font-bold">Unsubscribe</h1>
            <p className="text-muted-foreground text-sm">Are you sure you want to unsubscribe from our emails?</p>
            <Button onClick={handleUnsubscribe} disabled={submitting} className="w-full">
              {submitting ? 'Processing...' : 'Confirm Unsubscribe'}
            </Button>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="w-12 h-12 mx-auto text-primary" />
            <h1 className="text-xl font-bold">Unsubscribed</h1>
            <p className="text-muted-foreground text-sm">You have been successfully unsubscribed.</p>
          </>
        )}

        {status === 'already' && (
          <>
            <CheckCircle2 className="w-12 h-12 mx-auto text-muted-foreground" />
            <h1 className="text-xl font-bold">Already Unsubscribed</h1>
            <p className="text-muted-foreground text-sm">This email has already been unsubscribed.</p>
          </>
        )}

        {(status === 'invalid' || status === 'error') && (
          <>
            <AlertCircle className="w-12 h-12 mx-auto text-destructive" />
            <h1 className="text-xl font-bold">Invalid Link</h1>
            <p className="text-muted-foreground text-sm">This unsubscribe link is invalid or has expired.</p>
          </>
        )}
      </div>
    </div>
  );
}
