import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, Sparkles, TrendingUp, Clock, Gift, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { NotificationSheet } from '@/components/NotificationSheet';
import { SearchAutosuggest } from '@/components/SearchAutosuggest';
import { LampHero } from '@/components/LampHero';
import { AisleRail } from '@/components/AisleRail';
import { CartBar } from '@/components/CartBar';
import { OrderAgain } from '@/components/OrderAgain';
import { ReviewTicker } from '@/components/ReviewTicker';
import { Button } from '@/components/ui/button';
import { productsApi, categoriesApi, shippingDatesApi, promotionsApi, Product, Category, PromotionItem, isInStock, isOnDeal } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { rewardsApi } from '@/lib/rewardsApi';
import logo from '@/assets/logo.jpg';
import { endOfDay, format, parseISO } from 'date-fns';
import { formatEtaRange } from '@/lib/utils';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

// Popularity score: reviews/ratings are the real demand signal; featured and
// discounted items get a boost. Ties fall back to newest first.
const popularityScore = (p: Product) =>
  (p.reviewCount || 0) * 2 + (p.rating || 0) * 3 + (p.featured ? 25 : 0) + (p.hasDiscount || p.originalPrice ? 5 : 0);
const rankByPopularity = (list: Product[]) =>
  [...list].sort(
    (a, b) =>
      popularityScore(b) - popularityScore(a) ||
      (b.createdAt ? new Date(b.createdAt).getTime() : 0) - (a.createdAt ? new Date(a.createdAt).getTime() : 0)
  );

type QuickAction ='trending' | 'recent' | 'deals' | null;

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [rewards, setRewards] = useState<{ balance: number; spinReady: boolean } | null>(null);

  // Points balance for the Rewards strip; silently skipped if the rewards service is unreachable
  useEffect(() => {
    if (!isAuthenticated) {
      setRewards(null);
      return;
    }
    rewardsApi
      .get({ limit: 1 })
      .then((r) => setRewards({ balance: r.balance, spinReady: !!(r.spin?.enabled && r.spin.available) }))
      .catch(() => {});
  }, [isAuthenticated]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [displayedProducts, setDisplayedProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeQuickAction, setActiveQuickAction] = useState<QuickAction>(null);
  const [nextShippingDate, setNextShippingDate] = useState<string | null>(null);
  const [orderWindowCloseDate, setOrderWindowCloseDate] = useState<string | null>(null);
  const [showLoadMore, setShowLoadMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [cutoffText, setCutoffText] = useState<string | null>(null);
  const [dealsCount, setDealsCount] = useState(0);
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);

  useEffect(() => {
    loadData();
    loadShippingDate();
    // warm the full-catalog cache in the background so Search (which does local
    // client-side matching) doesn't hit a multi-second cold fetch on first use
    productsApi
      .getAllCached()
      .then((all) => setDealsCount(all.filter((p) => isInStock(p) && isOnDeal(p)).length))
      .catch(() => {});
    // Order-level offers (coupons like "$20 off over $99") also count as deals
    promotionsApi
      .getActive()
      .then((res) => {
        const list = res?.promotions?.length ? res.promotions : res?.promotion ? [res.promotion] : [];
        setPromotions(list.filter((p) => p.code && !p.soldOut));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      loadProductsByCategory(selectedCategory);
      setActiveQuickAction(null);
    } else if (!activeQuickAction) {
      // Show trending products by default
      setDisplayedProducts(trendingProducts);
    }
  }, [selectedCategory, trendingProducts]);

  // Live countdown to the order-window cut-off, mirrors the shipping window widget
  useEffect(() => {
    if (!orderWindowCloseDate) {
      setCutoffText(null);
      return;
    }
    const tick = () => {
      // Date-only values (e.g. "2026-10-14") mean the window closes at the END of that day
      const parsed = parseISO(orderWindowCloseDate);
      const cutoff = /^\d{4}-\d{2}-\d{2}$/.test(orderWindowCloseDate) ? endOfDay(parsed) : parsed;
      const ms = cutoff.getTime() - Date.now();
      if (ms <= 0) {
        setCutoffText('Window closed');
        return;
      }
      const d = Math.floor(ms / 864e5);
      const h = Math.floor(ms / 36e5) % 24;
      const m = Math.floor(ms / 6e4) % 60;
      setCutoffText(d > 0 ? `${d}d ${h}h left` : `${h}h ${m}m left`);
    };
    tick();
    const interval = setInterval(tick, 60000);
    return () => clearInterval(interval);
  }, [orderWindowCloseDate]);

  // Filter products with stock > 0 (in stock)
  const filterInStockProducts = (products: Product[]) => {
    return products.filter(isInStock);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load the whole catalog up front; the backend's sort=popular is a no-op,
      // so Trending is ranked client-side from popularity signals.
      const [categoriesRes, featuredRes, allProducts] = await Promise.all([
        categoriesApi.getAll(),
        productsApi.getAll({ featured: true, limit: 10 }),
        productsApi.getAllCached(),
      ]);
      setCategories(categoriesRes.categories || []);
      setFeaturedProducts(filterInStockProducts(featuredRes.products || []));
      const trending = rankByPopularity(filterInStockProducts(allProducts)).slice(0, 20);
      setTrendingProducts(trending);
      setDisplayedProducts(trending);
      // More products are always available via the full-catalog cache (see loadMoreProducts)
      setShowLoadMore(true);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadShippingDate = async () => {
    try {
      const res = await shippingDatesApi.getAvailable();
      if (res.nextAvailable) {
        setNextShippingDate(res.nextAvailable);
      } else if (res.dates && res.dates.length > 0) {
        setNextShippingDate(res.dates[0].date);
        if (res.dates[0].orderWindowCloseDate) {
          setOrderWindowCloseDate(res.dates[0].orderWindowCloseDate);
        }
      }
      if (res.orderWindowCloseDate) {
        setOrderWindowCloseDate(res.orderWindowCloseDate);
      }
    } catch (error) {
      console.error('Failed to load shipping dates:', error);
    }
  };

  const loadProductsByCategory = async (category: string) => {
    try {
      const res = await productsApi.getByCategory(category);
      setDisplayedProducts(filterInStockProducts(res.products || []));
      setShowLoadMore(false);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  // The backend's `sort=popular&limit=20` response carries no lastKey, so the
  // server can't page past the first 20. Page through the (cached) full catalog
  // client-side instead, skipping anything already on screen.
  const LOAD_MORE_BATCH = 40;
  const loadMoreProducts = async () => {
    setIsLoadingMore(true);
    try {
      const all = filterInStockProducts(await productsApi.getAllCached());
      const shown = new Set(displayedProducts.map(p => p.id));
      const remaining = all.filter(p => !shown.has(p.id));
      const batch = remaining.slice(0, LOAD_MORE_BATCH);
      setDisplayedProducts(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        return [...prev, ...batch.filter(p => !existingIds.has(p.id))];
      });
      setShowLoadMore(remaining.length > batch.length);
    } catch (error) {
      console.error('Failed to load more products:', error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleQuickAction = async (action: QuickAction) => {
    if (action === activeQuickAction) {
      setActiveQuickAction(null);
      setSelectedCategory(null);
      setDisplayedProducts(trendingProducts);
      setShowLoadMore(true);
      return;
    }

    setActiveQuickAction(action);
    setSelectedCategory(null);
    setIsLoading(true);

    try {
      if (action === 'recent') {
        // Backend's sort=newest param is a no-op (ignored server-side), so
        // "Recent" is sorted client-side by the real createdAt field instead —
        // otherwise it just returned the same list as Trending.
        const all = await productsApi.getAllCached();
        const sorted = [...all].sort((a, b) => {
          const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bt - at;
        });
        setDisplayedProducts(filterInStockProducts(sorted).slice(0, 20));
      } else if (action === 'deals') {
        // Deals = any in-stock product with a discount (e.g. 10% off), biggest saving first.
        const all = await productsApi.getAllCached();
        const pct = (p: Product) => (p.originalPrice ? 1 - p.price / p.originalPrice : 0);
        const deals = all.filter((p) => isInStock(p) && isOnDeal(p)).sort((a, b) => pct(b) - pct(a));
        setDealsCount(deals.length);
        setDisplayedProducts(deals);
      } else {
        let res;
        switch (action) {
          case 'trending':
            res = { products: rankByPopularity(filterInStockProducts(await productsApi.getAllCached())).slice(0, 20) };
            break;
          default:
            res = await productsApi.getAll({ limit: 30 });
        }
        setDisplayedProducts(filterInStockProducts(res.products || []));
      }
      setShowLoadMore(false);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (searchQuery: string) => {
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const formatShippingDate = (dateStr: string) => {
    try {
      const date = parseISO(dateStr);
      return format(date, 'EEE, MMM d');
    } catch {
      return dateStr;
    }
  };

  const totalProductCount = useMemo(
    () => categories.reduce((sum, c) => sum + (c.productCount || 0), 0),
    [categories]
  );

  const railItems: { icon: typeof TrendingUp; label: string; small: string; action: QuickAction; stroke: string }[] = [
    { icon: TrendingUp, label: 'Trending', small: `${trendingProducts.length || 20} ITEMS`, action: 'trending', stroke: '#3EC8F5' },
    { icon: Clock, label: 'Recent', small: 'NEW IN', action: 'recent', stroke: '#4FE3AE' },
    { icon: Gift, label: 'Deals', small: `${dealsCount + promotions.length} LIVE`, action: 'deals', stroke: '#9BFFDD' },
  ];

  return (
    <div className="home-v3 min-h-screen pb-28" style={{ background: 'var(--sheet)' }}>
      {/* ══ DARK ZONE ══ */}
      <div className="dark-zone">
        <div className="glow-blob b1" />
        <div className="glow-blob b2" />

        <header
          className="sticky top-0 z-20 px-5 pt-5 pb-3.5"
          style={{ background: 'linear-gradient(180deg, rgba(4,36,30,.9) 58%, rgba(4,36,30,0) 100%)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}
        >
          <div className="flex items-center gap-3">
            <motion.div
              className="w-[46px] h-[46px] rounded-[15px] grid place-items-center flex-none"
              whileHover={{ rotate: [0, -5, 5, 0] }}
              transition={{ duration: 0.5 }}
              style={{
                background: 'linear-gradient(150deg,var(--mint) 0%, var(--emerald) 40%, var(--blue) 100%)',
                boxShadow: '0 12px 26px -10px rgba(79,227,174,.85), inset 0 1px 0 rgba(255,255,255,.5)',
              }}
            >
              <img src={logo} alt="Saaga Online" className="w-8 h-8 rounded-lg object-contain" />
            </motion.div>
            <div className="min-w-0">
              <div className="font-display font-extrabold text-[20px] tracking-[-.025em] leading-tight" style={{ color: '#F2FFFA' }}>
                Saaga Online
              </div>
              <button
                onClick={() => navigate(isAuthenticated ? '/addresses' : '/auth')}
                className="flex items-center gap-1.5 mt-0.5 text-[12.5px] font-medium"
                style={{ color: 'var(--muted-d)' }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                  <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" stroke="#4FE3AE" strokeWidth={2.2} />
                  <circle cx="12" cy="10" r="2.4" fill="#4FE3AE" />
                </svg>
                Deliver to <b style={{ color: '#EAFBF5', fontWeight: 700 }}>{isAuthenticated ? 'Home' : 'Select Location'}</b>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="ml-auto flex-none">
              <NotificationSheet />
            </div>
          </div>

          <div className="mt-3.5">
            <SearchAutosuggest onSearch={handleSearch} />
          </div>
        </header>

        {/* Shipping window */}
        {nextShippingDate && (
          <section
            className="rise relative z-[2]"
            style={{
              margin: '12px 20px 0',
              padding: '11px 14px 12px',
              borderRadius: 18,
              background: 'linear-gradient(140deg, rgba(255,255,255,.11), rgba(255,255,255,.04))',
              border: '1px solid var(--line-d)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="ship-icon-ping relative w-[33px] h-[33px] rounded-[11px] grid place-items-center flex-none"
                style={{ background: 'linear-gradient(140deg,var(--emerald),#0A3C63)', boxShadow: '0 12px 22px -10px rgba(15,185,129,.85)' }}
              >
                <Truck className="w-4 h-4" style={{ color: '#EAFBF5' }} />
              </span>
              <div>
                <div className="font-mono-v3 text-[8.5px] tracking-[.14em] uppercase" style={{ color: 'var(--muted-d)' }}>ETA</div>
                <div className="font-display font-bold text-[14.5px] tracking-[-.025em] mt-0.5" style={{ color: '#F2FFFA' }}>
                  {formatEtaRange(nextShippingDate)}
                </div>
              </div>
              {orderWindowCloseDate && (
                <div className="ml-auto text-right">
                  <div className="font-mono-v3 text-[8.5px] tracking-[.14em] uppercase" style={{ color: 'var(--muted-d)' }}>
                    Order by
                  </div>
                  <div className="font-display font-bold text-[14px] tracking-[-.02em] mt-0.5" style={{ color: '#F2FFFA' }}>
                    {formatShippingDate(orderWindowCloseDate)}
                  </div>
                  {cutoffText && (
                    <div className="font-mono-v3 text-[12.5px] font-bold mt-0.5" style={{ color: cutoffText.startsWith('0d') || cutoffText === 'Window closed' ? '#FFB25C' : 'var(--cyan)' }}>
                      {cutoffText}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Lamp hero — swipeable carousel of all active coupon offers */}
        <LampHero />

        {/* Quick action rail */}
        <div className="rise relative z-[2] grid grid-cols-3 gap-2.5" style={{ margin: '12px 20px 0' }}>
          {railItems.map((item) => {
            const isActive = activeQuickAction === item.action;
            return (
              <button
                key={item.label}
                onClick={() => handleQuickAction(item.action)}
                className="grid justify-items-center gap-1.5 rounded-[17px] py-2.5 px-2 transition-all"
                style={{
                  border: '1px solid var(--line-d)',
                  background: isActive ? 'linear-gradient(120deg,#05473A,#0A3C63)' : 'rgba(255,255,255,.06)',
                  color: '#EAFBF5',
                }}
              >
                <item.icon className="w-[19px] h-[19px]" style={{ color: item.stroke }} />
                <span className="text-[11.5px] font-bold tracking-[-.01em]">{item.label}</span>
                <small className="font-mono-v3 text-[9px] tracking-[.06em]" style={{ color: 'var(--muted-d)' }}>{item.small}</small>
              </button>
            );
          })}
        </div>

        {/* Rewards hint */}
        <button
          onClick={() => navigate('/rewards')}
          className="rise relative z-[2] flex items-center gap-3 text-left w-[calc(100%-40px)]"
          style={{
            margin: '12px 20px 0',
            padding: '11px 14px',
            borderRadius: 18,
            background: 'linear-gradient(140deg, rgba(245,184,61,.2), rgba(255,255,255,.05))',
            border: '1px solid rgba(245,184,61,.35)',
            color: '#F2FFFA',
          }}
        >
          <span className="w-[33px] h-[33px] rounded-[11px] grid place-items-center flex-none" style={{ background: 'linear-gradient(140deg,#F5B83D,#E08A1E)', boxShadow: '0 12px 22px -10px rgba(245,184,61,.85)' }}>
            <Sparkles className="w-4 h-4" style={{ color: '#07302A' }} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display font-bold text-[14px] tracking-[-.02em]">Earn points on every order</span>
            <span className="block text-[11.5px]" style={{ color: 'var(--muted-d)' }}>
              {isAuthenticated && rewards ? `${rewards.balance.toLocaleString()} pts · tap to view rewards` : 'Plus a free lucky spin every month'}
            </span>
          </span>
          {rewards?.spinReady && (
            <span className="font-mono-v3 text-[9.5px] font-bold tracking-[.08em] uppercase px-2 py-1 rounded-full flex-none" style={{ background: '#F5B83D', color: '#07302A' }}>
              Spin ready
            </span>
          )}
          <ChevronRight className="w-4 h-4 flex-none" style={{ color: 'var(--muted-d)' }} />
        </button>

        {/* Auto-rotating 4+ star customer review ticker */}
        <div className="mb-[22px]">
          <ReviewTicker />
        </div>
      </div>

      {/* ══ LIGHT SHELF ══ */}
      <div className="relative z-[3] -mt-[22px] rounded-t-[34px]" style={{ background: 'var(--sheet)', boxShadow: '0 -18px 40px -18px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.9)', paddingTop: 10 }}>
        <div className="w-[42px] h-1 rounded-full mx-auto" style={{ background: 'rgba(7,48,42,.16)' }} />
        <div className="font-mono-v3 text-[9.5px] tracking-[.16em] uppercase" style={{ margin: '12px 20px 0', color: 'var(--muted-l)' }}>
          {totalProductCount > 0 ? `${totalProductCount} items in stock` : 'Fresh groceries, delivered'}
        </div>

        <div className="flex items-end justify-between" style={{ margin: '14px 20px 12px' }}>
          <h2 className="font-display font-bold text-[21px] tracking-[-.035em]" style={{ color: '#07302A' }}>Shop by aisle</h2>
          <button onClick={() => navigate('/categories')} className="font-mono-v3 text-[10.5px] tracking-[.1em] uppercase font-semibold" style={{ color: 'var(--blue)' }}>
            See all
          </button>
        </div>
        <AisleRail
          categories={categories}
          onSelectAll={() => {
            setSelectedCategory(null);
            setActiveQuickAction(null);
            setDisplayedProducts(trendingProducts);
            setShowLoadMore(true);
          }}
          onSelectCategory={(name) => navigate(`/category/${encodeURIComponent(name)}`)}
        />

        {/* Previously ordered items — one-tap reorder */}
        {!selectedCategory && !activeQuickAction && <OrderAgain />}

        {/* Featured Products */}
        {!selectedCategory && !activeQuickAction && featuredProducts.length > 0 && (
          <motion.section
            variants={containerVariants}
            initial="hidden"
            animate="show"
            style={{ marginTop: 22 }}
          >
            <div className="flex items-center justify-between" style={{ margin: '0 20px 12px' }}>
              <div className="flex items-center gap-2">
                <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}>
                  <Sparkles className="w-5 h-5" style={{ color: 'var(--emerald)' }} />
                </motion.div>
                <h2 className="font-display font-bold text-[21px] tracking-[-.035em]" style={{ color: '#07302A' }}>Featured</h2>
              </div>
            </div>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2" style={{ padding: '0 20px' }}>
              {featuredProducts.map((product, idx) => (
                <motion.div key={product.id} variants={itemVariants} custom={idx} className="w-[160px] flex-shrink-0">
                  <ProductCard product={product} onClick={() => navigate(`/product/${product.id}`)} />
                </motion.div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Trending / filtered grid */}
        <motion.section variants={containerVariants} initial="hidden" animate="show" style={{ marginTop: 22 }}>
          <div className="flex items-end justify-between" style={{ margin: '0 20px 12px' }}>
            <h2 className="font-display font-bold text-[21px] tracking-[-.035em]" style={{ color: '#07302A' }}>
              {activeQuickAction
                ? activeQuickAction === 'trending' ? 'Trending this week'
                  : activeQuickAction === 'recent' ? 'Recently added'
                  : 'Special deals'
                : selectedCategory || 'Trending this week'}
            </h2>
            <span className="font-mono-v3 text-[10.5px]" style={{ color: 'var(--muted-l)' }}>
              {displayedProducts.length} ITEMS
            </span>
          </div>
          {activeQuickAction === 'deals' && !isLoading && promotions.length > 0 && (
            <div className="flex flex-col gap-2.5" style={{ padding: '0 20px', marginBottom: 14 }}>
              {promotions.map((promo) => {
                const min = promo.minPurchaseAmount ?? promo.minOrderAmount ?? 0;
                const off = promo.discountType === 'percentage' ? `${promo.discountValue}% OFF` : `$${promo.discountValue} OFF`;
                return (
                  <div
                    key={promo.code}
                    className="rounded-[18px] p-4 text-white"
                    style={{ background: 'linear-gradient(120deg,#05473A,#0A3C63)' }}
                  >
                    <p className="font-mono-v3 text-[10px] tracking-[.1em] opacity-80">{off}{min > 0 ? ` · MIN $${min}` : ''}</p>
                    <p className="font-display font-bold text-[16px] mt-1">{promo.description || `Save ${off.toLowerCase()}`}</p>
                    <p className="text-[12px] mt-1.5 opacity-90">
                      Use code <span className="font-mono-v3 font-bold tracking-wider bg-white/15 px-2 py-0.5 rounded-md">{promo.code}</span> at checkout
                    </p>
                  </div>
                );
              })}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3" style={{ padding: '0 20px' }}>
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}>
                    <ProductCardSkeleton />
                  </motion.div>
                ))
              : displayedProducts.map((product, idx) => (
                  <motion.div key={product.id} variants={itemVariants} custom={idx}>
                    <ProductCard product={product} onClick={() => navigate(`/product/${product.id}`)} />
                  </motion.div>
                ))}
          </div>

          {!isLoading && showLoadMore && displayedProducts.length > 0 && !selectedCategory && !activeQuickAction && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 text-center px-5">
              <Button variant="outline" size="lg" onClick={loadMoreProducts} disabled={isLoadingMore} className="w-full max-w-xs">
                {isLoadingMore ? 'Loading...' : 'Load More Products'}
              </Button>
            </motion.div>
          )}

          {!isLoading && displayedProducts.length === 0 && !(activeQuickAction === 'deals' && promotions.length > 0) && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-12">
              <p className="text-muted-foreground">
                {activeQuickAction === 'deals'
                  ? 'No deals right now — check back soon!'
                  : 'No products available'}
              </p>
            </motion.div>
          )}
        </motion.section>

        <div style={{ height: 40 }} />
      </div>

      <CartBar />
    </div>
  );
}
