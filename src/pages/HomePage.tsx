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
import { Button } from '@/components/ui/button';
import { productsApi, categoriesApi, shippingDatesApi, Product, Category } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import logo from '@/assets/logo.jpg';
import { format, parseISO } from 'date-fns';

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

type QuickAction = 'trending' | 'recent' | 'deals' | null;

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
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
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [cutoffText, setCutoffText] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    loadShippingDate();
    // warm the full-catalog cache in the background so Search (which does local
    // client-side matching) doesn't hit a multi-second cold fetch on first use
    productsApi.getAllCached().catch(() => {});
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
      const cutoff = parseISO(orderWindowCloseDate);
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
    return products.filter(p => p.stock > 0);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [categoriesRes, featuredRes, trendingRes] = await Promise.all([
        categoriesApi.getAll(),
        productsApi.getAll({ featured: true, limit: 10 }),
        productsApi.getAll({ sort: 'popular', limit: 20 }),
      ]);
      setCategories(categoriesRes.categories || []);
      setFeaturedProducts(filterInStockProducts(featuredRes.products || []));
      const trending = filterInStockProducts(trendingRes.products || []);
      setTrendingProducts(trending);
      setDisplayedProducts(trending);
      // Store the lastKey from the initial trending load for pagination
      setLastKey(trendingRes.lastKey || null);
      setShowLoadMore(!!trendingRes.lastKey);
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

  const loadMoreProducts = async () => {
    setIsLoadingMore(true);
    try {
      const res = await productsApi.getAll({ limit: 100, lastKey: lastKey || undefined });
      const newProducts = filterInStockProducts(res.products || []);
      setDisplayedProducts(prev => {
        const existingIds = new Set(prev.map(p => p.id));
        const uniqueNew = newProducts.filter(p => !existingIds.has(p.id));
        return [...prev, ...uniqueNew];
      });
      if (res.lastKey) {
        setLastKey(res.lastKey);
        setShowLoadMore(true);
      } else {
        setLastKey(null);
        setShowLoadMore(false);
      }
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
      let res;
      switch (action) {
        case 'trending':
          res = await productsApi.getAll({ sort: 'popular', limit: 20 });
          break;
        case 'recent':
          res = await productsApi.getAll({ sort: 'newest', limit: 20 });
          break;
        case 'deals':
          res = await productsApi.getAll({ featured: true, limit: 20 });
          break;
        default:
          res = await productsApi.getAll({ limit: 30 });
      }
      setDisplayedProducts(filterInStockProducts(res.products || []));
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
    { icon: Gift, label: 'Deals', small: `${featuredProducts.length || 0} LIVE`, action: 'deals', stroke: '#9BFFDD' },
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
                <div className="font-mono-v3 text-[8.5px] tracking-[.14em] uppercase" style={{ color: 'var(--muted-d)' }}>Next delivery</div>
                <div className="font-display font-bold text-[14.5px] tracking-[-.025em] mt-0.5" style={{ color: '#F2FFFA' }}>
                  {formatShippingDate(nextShippingDate)}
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

        {/* Lamp hero — press and hold to claim */}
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

          {!isLoading && displayedProducts.length === 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-12">
              <p className="text-muted-foreground">No products available</p>
            </motion.div>
          )}
        </motion.section>

        <div style={{ height: 40 }} />
      </div>

      <CartBar />
    </div>
  );
}
