import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Star } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  AppReview,
  PublicReview,
  PublicReviewsPagination,
  PublicReviewsSummary,
  reviewsApi,
} from '@/lib/api';
import { ReviewSheet } from '@/components/ReviewSheet';

// Single configurable auto-rotation interval (ms) — 2 to 3 seconds
const TICKER_INTERVAL_MS = 2800;
const TICKER_FETCH_LIMIT = 15;
const MAX_VISIBLE_DOTS = 5;
const SWIPE_THRESHOLD_PX = 36;

function formatFirstLastInitial(rawName?: string | null): string {
  if (!rawName) return 'Customer';
  const parts = rawName.trim().replace(/\s+/g, ' ').split(' ').filter(Boolean);
  if (!parts.length) return 'Customer';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export function ReviewTicker() {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [summary, setSummary] = useState<PublicReviewsSummary | null>(null);
  const [pagination, setPagination] = useState<PublicReviewsPagination | null>(null);
  const [myReview, setMyReview] = useState<AppReview | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  const myDisplayName = useMemo(() => formatFirstLastInitial(user?.name), [user?.name]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    let cancelled = false;
    reviewsApi
      .getPublic({ page: 1, limit: TICKER_FETCH_LIMIT })
      .then((res) => {
        if (cancelled) return;
        const fourPlus = (res.reviews || []).filter(
          (r) => typeof r.rating === 'number' && r.rating >= 4 && r.rating <= 5
        );
        setReviews(fourPlus);
        setSummary(res.summary || null);
        setPagination(res.pagination || null);
        setHasError(false);
      })
      .catch(() => {
        if (!cancelled) {
          setHasError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setHasLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setMyReview(null);
      return;
    }
    let cancelled = false;
    reviewsApi
      .getMine()
      .then(({ review }) => {
        if (!cancelled) setMyReview(review || null);
      })
      .catch(() => {
        // Silent fallback — public ticker still works even if getMine fails
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Build ordered ticker slides:
  // 1) Defensively restrict to 4+ stars
  // 2) Pin signed-in user's 4+ star review first (never show <4 star review in ticker)
  // 3) Prioritize reviews with written comments
  const slides = useMemo(() => {
    const publicFourPlus = reviews.filter(
      (r) => typeof r.rating === 'number' && r.rating >= 4 && r.rating <= 5
    );
    const withComment = publicFourPlus.filter((r) => (r.comment || '').trim().length > 0);
    const withoutComment = publicFourPlus.filter((r) => (r.comment || '').trim().length === 0);
    const prioritized = [...withComment, ...withoutComment];

    if (myReview && myReview.rating >= 4) {
      const match = myReview.id
        ? prioritized.find((r) => r.id === myReview.id)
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
      const rest = prioritized.filter((r) => r.id !== pinned.id && !r.isCurrentUser);
      return [pinned, ...rest];
    }

    return prioritized;
  }, [reviews, myReview, myDisplayName]);

  useEffect(() => {
    setActiveIndex((prev) => (slides.length ? Math.min(prev, slides.length - 1) : 0));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused || sheetOpen || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, TICKER_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, sheetOpen, prefersReducedMotion]);

  // Cold-start / empty / error states: fail silently and hide cleanly
  if (!hasLoaded || hasError || slides.length === 0) {
    return null;
  }

  const current = slides[activeIndex];
  const commentText = (current.comment || '').trim();
  const multi = slides.length > 1;

  // Compact sliding window of pagination dots (max 5 visible)
  const dotCount = Math.min(slides.length, MAX_VISIBLE_DOTS);
  const windowStart =
    slides.length <= MAX_VISIBLE_DOTS
      ? 0
      : Math.max(0, Math.min(activeIndex - Math.floor(MAX_VISIBLE_DOTS / 2), slides.length - MAX_VISIBLE_DOTS));
  const dotIndices = Array.from({ length: dotCount }, (_, i) => windowStart + i);

  const handleTouchStart = (e: React.TouchEvent<HTMLButtonElement>) => {
    setIsPaused(true);
    didSwipeRef.current = false;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLButtonElement>) => {
    setIsPaused(false);
    if (!multi || touchStartXRef.current === null) {
      touchStartXRef.current = null;
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
      didSwipeRef.current = true;
      setActiveIndex((prev) =>
        delta < 0 ? (prev + 1) % slides.length : (prev - 1 + slides.length) % slides.length
      );
    }
  };

  const handleOpenSheet = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    setSheetOpen(true);
  };

  return (
    <>
      <div className="rise relative z-[2]" style={{ margin: '12px 20px 0' }}>
        <div
          className="font-mono-v3 text-[9.5px] font-semibold uppercase tracking-[.14em] mb-1.5 px-0.5"
          style={{ color: 'var(--muted-d)' }}
        >
          What shoppers say
        </div>
        <button
          type="button"
          onClick={handleOpenSheet}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => {
            setIsPaused(false);
            touchStartXRef.current = null;
          }}
          aria-label="View customer reviews"
          className="w-full min-h-[48px] flex items-center gap-2.5 text-left rounded-[16px] px-3.5 py-2.5 transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4FE3AE]/60"
          style={{
            background: 'linear-gradient(140deg, rgba(255,255,255,.09), rgba(255,255,255,.03))',
            border: '1px solid var(--line-d)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            color: '#EAFBF5',
          }}
        >
          <div className="min-w-0 flex-1 overflow-hidden">
            <div
              key={current.id}
              className={`flex items-center gap-1.5 min-w-0 ${prefersReducedMotion ? '' : 'review-ticker-slide'}`}
            >
              <span className="inline-flex items-center gap-1 flex-none font-mono-v3 text-[11px] font-bold text-[#F5B83D]">
                <Star className="w-3 h-3" fill="currentColor" aria-hidden="true" />
                {current.rating.toFixed(1)}
              </span>

              {current.isCurrentUser && (
                <span className="flex-none font-mono-v3 text-[8.5px] font-bold uppercase tracking-[.06em] px-1.5 py-0.5 rounded-full bg-[#4FE3AE]/20 text-[#9BFFDD] leading-none">
                  Your review
                </span>
              )}

              <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-medium text-[#EAFBF5]/90">
                <span aria-hidden="true" className="text-[#8FB6B0]">· </span>
                {commentText ? `“${commentText}”` : 'Rated the app'}
                <span className="text-[#9CC3BD] font-normal"> — {current.displayName || 'Customer'}</span>
              </span>
            </div>
          </div>

          <ChevronRight className="w-4 h-4 flex-none" style={{ color: 'var(--muted-d)' }} />
        </button>

        {multi && (
          <div
            className="flex items-center justify-center gap-1 mt-1.5"
            aria-label={`Review ${activeIndex + 1} of ${slides.length}`}
          >
            {dotIndices.map((idx) => {
              const isActive = idx === activeIndex;
              return (
                <span
                  key={idx}
                  className="h-[4px] rounded-full transition-all duration-300"
                  style={{
                    width: isActive ? 14 : 4,
                    background: isActive ? 'var(--mint)' : 'rgba(255,255,255,.28)',
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      <ReviewSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initialReviews={reviews}
        initialSummary={summary}
        initialPagination={pagination}
        myReview={myReview}
        myDisplayName={myDisplayName}
      />
    </>
  );
}
