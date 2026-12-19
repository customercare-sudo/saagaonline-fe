import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { reviewsApi, AppReview } from '@/lib/api';

const MAX_COMMENT = 1000;
const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export default function ReviewPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [existing, setExisting] = useState<AppReview | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }
    // Pre-fill with the user's current review, if any. A failure here just
    // leaves a blank form — it must never block leaving a review.
    reviewsApi
      .getMine()
      .then(({ review }) => {
        if (review) {
          setExisting(review);
          setRating(review.rating);
          setComment(review.comment || '');
        }
      })
      .catch((error) => console.error('Failed to load existing review:', error))
      .finally(() => setIsLoading(false));
  }, [isAuthenticated]);

  const handleSubmit = async () => {
    if (rating < 1) {
      toast.error('Please select a star rating');
      return;
    }
    setIsSubmitting(true);
    try {
      const trimmed = comment.trim();
      await reviewsApi.submit({ rating, ...(trimmed ? { comment: trimmed } : {}) });
      toast.success(existing ? 'Your review has been updated' : 'Thanks for your review!');
      navigate('/profile');
    } catch (error) {
      console.error('Failed to submit review:', error);
      toast.error('Could not submit your review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Rate Saaga" />
        <div className="flex flex-col items-center px-4 py-20 text-center">
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">Sign in to leave a review for Saaga Online.</p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Rate Saaga" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="v3-card mx-4 mt-4 p-6">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-[#0FB981]" />
          </div>
        ) : (
          <>
            <h2 className="font-display font-bold text-lg text-[#07302A] text-center">
              {existing ? 'Update your review' : 'How are we doing?'}
            </h2>
            <p className="text-sm text-[#6D8F89] text-center mt-1">
              Tell us about your experience with Saaga Online.
            </p>

            <div className="flex justify-center gap-2 mt-5" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  onClick={() => setRating(n)}
                  className="p-1 transition-transform active:scale-90"
                >
                  <Star
                    className={`w-9 h-9 ${n <= rating ? 'text-[#F5B301]' : 'text-[#B9CCC8]'}`}
                    fill={n <= rating ? 'currentColor' : 'none'}
                  />
                </button>
              ))}
            </div>
            <p className="text-center text-sm font-medium text-[#07302A] mt-2 h-5">{RATING_LABELS[rating]}</p>

            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
              placeholder="Share more details (optional)"
              rows={5}
              maxLength={MAX_COMMENT}
              className="mt-4"
            />
            <p className="text-right text-xs text-[#6D8F89] mt-1">
              {comment.length}/{MAX_COMMENT}
            </p>

            <Button className="w-full mt-4" onClick={handleSubmit} disabled={isSubmitting || rating < 1}>
              {isSubmitting ? 'Submitting...' : existing ? 'Update Review' : 'Submit Review'}
            </Button>
          </>
        )}
      </motion.div>
    </div>
  );
}
