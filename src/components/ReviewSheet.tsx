import { useEffect, useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Loader2, Pencil, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  AppReview,
  PublicReview,
  PublicReviewsPagination,
  PublicReviewsSummary,
  reviewsApi,
} from '@/lib/api';

const PAGE_LIMIT = 15;

interface ReviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialReviews: PublicReview[];
  initialSummary: PublicReviewsSummary | null;
  initialPagination: PublicReviewsPagination | null;
  myReview: AppReview | null;
  myDisplayName: string;
}

const formatDate = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy');
  } catch {
    return '';
  }
};

function StarRow({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'xs' }) {
  const cls = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${n <= Math.round(rating) ? 'text-[#F5B301]' : 'text-[#CBD8D5]'}`}
          fill={n <= Math.round(rating) ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}

function ReviewCard({
  review,
  onEdit,
}: {
  review: PublicReview;
  onEdit?: () => void;
}) {
  const cleanComment = (review.comment || '').trim();
  return (
    <article className="v3-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-semibold text-[14px] text-[#07302A]">
              {review.displayName || 'Customer'}
            </span>
            {review.isCurrentUser && (
              <span className="font-mono-v3 text-[9px] font-bold uppercase tracking-[.08em] px-1.5 py-0.5 rounded-full bg-[#0FB981]/15 text-[#087F5B]">
                Your review
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <StarRow rating={review.rating} size="xs" />
            <span className="font-mono-v3 text-[11px] font-semibold text-[#07302A]">
              {review.rating.toFixed(1)}
            </span>
            {formatDate(review.updatedAt || review.createdAt) && (
              <span className="text-[11px] text-[#6D8F89]">
                · {formatDate(review.updatedAt || review.createdAt)}
              </span>
            )}
          </div>
        </div>
        {review.isCurrentUser && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold text-[#087F5B] bg-[#0FB981]/10 hover:bg-[#0FB981]/20 transition-colors flex-none"
          >
            <Pencil className="w-3 h-3" />
            Edit
          </button>
        )}
      </div>

      {cleanComment ? (
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#21453F] whitespace-pre-wrap break-words">
          {cleanComment}
        </p>
      ) : (
        <p className="mt-2 text-[12.5px] italic text-[#6D8F89]">Rated the app</p>
      )}
    </article>
  );
}

export function ReviewSheet({
  open,
  onOpenChange,
  initialReviews,
  initialSummary,
  initialPagination,
  myReview,
  myDisplayName,
}: ReviewSheetProps) {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<PublicReview[]>(initialReviews);
  const [summary, setSummary] = useState<PublicReviewsSummary | null>(initialSummary);
  const [pagination, setPagination] = useState<PublicReviewsPagination | null>(initialPagination);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    setReviews(initialReviews);
  }, [initialReviews]);

  useEffect(() => {
    setSummary(initialSummary);
  }, [initialSummary]);

  useEffect(() => {
    setPagination(initialPagination);
  }, [initialPagination]);

  const goToReviewForm = () => {
    onOpenChange(false);
    navigate('/review');
  };

  const handleLoadMore = async () => {
    if (!pagination?.hasMore || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const nextPage = (pagination.page || 1) + 1;
      const res = await reviewsApi.getPublic({ page: nextPage, limit: pagination.limit || PAGE_LIMIT });
      const incoming = (res.reviews || []).filter(
        (r) => typeof r.rating === 'number' && r.rating >= 4 && r.rating <= 5
      );
      setReviews((prev) => {
        const seen = new Set(prev.map((item) => item.id));
        return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
      });
      setPagination(res.pagination);
      if (res.summary) setSummary(res.summary);
    } catch (error) {
      console.error('Failed to load more reviews:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Defensively filter to 4+ stars and pin the signed-in user's 4+ review at the top.
  const orderedReviews = useMemo(() => {
    const publicFourPlus = reviews.filter(
      (r) => typeof r.rating === 'number' && r.rating >= 4 && r.rating <= 5
    );

    if (myReview && myReview.rating >= 4) {
      const match = myReview.id
        ? publicFourPlus.find((r) => r.id === myReview.id)
        : undefined;
      const pinned: PublicReview = match
        ? { ...match, isCurrentUser: true }
        : {
            id: myReview.id || 'current-user-review',
            rating: myReview.rating,
            comment: (myReview.comment || '').trim(),
            hasComment: Boolean((myReview.comment || '').trim()),
            displayName: myDisplayName,
            createdAt: myReview.createdAt || new Date().toISOString(),
            updatedAt: myReview.updatedAt || myReview.createdAt,
            isCurrentUser: true,
          };
      const rest = publicFourPlus.filter((r) => r.id !== pinned.id && !r.isCurrentUser);
      return [pinned, ...rest];
    }

    return publicFourPlus;
  }, [reviews, myReview, myDisplayName]);

  const totalCount = summary?.totalCount ?? orderedReviews.length;
  const averageRating = summary?.averageRating ?? (
    orderedReviews.length
      ? Math.round((orderedReviews.reduce((acc, r) => acc + r.rating, 0) / orderedReviews.length) * 10) / 10
      : null
  );

  const hasSubFourPrivateReview = Boolean(myReview && myReview.rating < 4);

  const body = (
    <div className="flex flex-col min-h-0 flex-1">
      {/* Header summary */}
      <div className="px-5 pt-2 pb-4 border-b border-[rgba(7,48,42,.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex items-center gap-1.5 rounded-2xl px-3 py-1.5 flex-none"
              style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}
            >
              <Star className="w-4 h-4 text-[#F5B83D]" fill="currentColor" />
              <span className="font-display font-bold text-[18px] text-white leading-none">
                {averageRating != null ? averageRating.toFixed(1) : '—'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[#07302A]">
                {totalCount} {totalCount === 1 ? 'review' : 'reviews'}
              </p>
              {summary?.distribution && (
                <p className="font-mono-v3 text-[10px] tracking-[.04em] text-[#6D8F89] mt-0.5">
                  5★ ({summary.distribution[5] ?? 0}) · 4★ ({summary.distribution[4] ?? 0})
                </p>
              )}
            </div>
          </div>

          {!myReview && (
            <Button size="sm" onClick={goToReviewForm} className="rounded-xl flex-none text-xs h-8 px-3">
              Write a review
            </Button>
          )}
        </div>

        {hasSubFourPrivateReview && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white border border-[rgba(7,48,42,.08)] px-3 py-2">
            <span className="text-[12px] text-[#4C6B66]">
              You’ve submitted a review. View or edit it anytime.
            </span>
            <button
              type="button"
              onClick={goToReviewForm}
              className="text-[12px] font-semibold text-[#087F5B] hover:underline flex-none"
            >
              Edit
            </button>
          </div>
        )}
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {orderedReviews.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-sm text-[#6D8F89]">No featured reviews yet.</p>
          </div>
        ) : (
          orderedReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              onEdit={review.isCurrentUser ? goToReviewForm : undefined}
            />
          ))
        )}

        {pagination?.hasMore && (
          <div className="pt-2 pb-1 text-center">
            <Button
              variant="outline"
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="w-full rounded-xl bg-white"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                'Load more reviews'
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="rounded-t-[28px] p-0 flex flex-col max-h-[85vh] border-t-0 gap-0"
          style={{ background: 'var(--sheet)' }}
        >
          <div className="w-[42px] h-1 rounded-full mx-auto mt-2.5 mb-1 flex-none bg-[rgba(7,48,42,.18)]" />
          <SheetHeader className="px-5 pr-12 pt-2 pb-1 text-left">
            <SheetTitle className="font-display font-bold text-[19px] tracking-[-.02em] text-[#07302A]">
              Customer reviews
            </SheetTitle>
            <SheetDescription className="sr-only">
              Ratings and written reviews from Saaga Online customers.
            </SheetDescription>
          </SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-lg max-h-[82vh] p-0 flex flex-col overflow-hidden rounded-[24px] border-0 gap-0"
        style={{ background: 'var(--sheet)' }}
      >
        <DialogHeader className="px-5 pr-12 pt-5 pb-1 text-left">
          <DialogTitle className="font-display font-bold text-[20px] tracking-[-.02em] text-[#07302A]">
            Customer reviews
          </DialogTitle>
          <DialogDescription className="sr-only">
            Ratings and written reviews from Saaga Online customers.
          </DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
