import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, ChevronRight, Sparkles, TrendingUp, Clock, Gift, Truck, Calendar, Timer } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { CategoryCard } from '@/components/CategoryCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { NotificationSheet } from '@/components/NotificationSheet';
import { SearchAutosuggest } from '@/components/SearchAutosuggest';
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

// Static banner content
const staticBanners = [
  {
    title: 'Madurai Ghee',
    subtitle: 'Freshly made by local farmers of Madurai',
    tag: 'Farm Fresh',
    color: 'from-amber-800 via-amber-700 to-yellow-700',
    accentColor: 'bg-yellow-400/20',
    ringColor: 'ring-yellow-300/30',
    dotColor: 'bg-yellow-300',
    icon: '🧈',
    decorIcon: '🌾',
  },
  {
    title: 'Kumbakonam Coffee',
    subtitle: 'Fresh ground coffee delivered at your doorstep',
    tag: 'Freshly Ground',
    color: 'from-stone-800 via-amber-900 to-stone-800',
    accentColor: 'bg-amber-300/20',
    ringColor: 'ring-amber-300/30',
    dotColor: 'bg-amber-300',
    icon: '☕',
    decorIcon: '🫘',
  },
  {
    title: 'Products from India',
    subtitle: 'Buy at MRP price, delivered to your doorstep',
    tag: 'Authentic',
    color: 'from-green-800 via-slate-800 to-orange-800',
    accentColor: 'bg-white/10',
    ringColor: 'ring-white/20',
    dotColor: 'bg-orange-300',
    icon: '🇮🇳',
    decorIcon: '✨',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([]);
  const [displayedProducts, setDisplayedProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentBanner, setCurrentBanner] = useState(0);
  const [activeQuickAction, setActiveQuickAction] = useState<QuickAction>(null);
  const [nextShippingDate, setNextShippingDate] = useState<string | null>(null);
  const [orderWindowCloseDate, setOrderWindowCloseDate] = useState<string | null>(null);
  const [showLoadMore, setShowLoadMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);

  // Auto-rotate banners
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % staticBanners.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadData();
    loadShippingDate();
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

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header with vibrant gradient */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 bg-gradient-to-r from-slate-900 via-emerald-900 to-slate-900 px-4 pt-4 pb-4 safe-top shadow-lg"
      >
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-white/10 to-transparent rounded-full -translate-y-24 translate-x-24" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-white/10 to-transparent rounded-full translate-y-16 -translate-x-16" />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-r from-white/5 to-white/5 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <motion.div 
              className="flex items-center gap-3"
              whileHover={{ scale: 1.02 }}
              transition={{ type: 'spring', stiffness: 400 }}
            >
              <motion.div
                className="relative"
                whileHover={{ rotate: [0, -5, 5, 0] }}
                transition={{ duration: 0.5 }}
              >
                <div className="absolute inset-0 bg-white/20 rounded-xl blur-md" />
                <img 
                  src={logo} 
                  alt="Saaga Online" 
                  className="relative w-12 h-12 rounded-xl object-contain aspect-square ring-2 ring-white/30"
                />
              </motion.div>
              <div>
                <h1 className="font-bold text-base leading-tight text-white">Saaga Online</h1>
                <button 
                  onClick={() => navigate(isAuthenticated ? '/addresses' : '/auth')}
                  className="flex items-center gap-1 text-white/70 text-sm hover:text-primary transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-primary" />
                  {isAuthenticated ? 'Home' : 'Select Location'}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
            <NotificationSheet />
          </div>

          <SearchAutosuggest onSearch={handleSearch} />
        </div>
      </motion.header>

      {/* Next Shipping Date Banner - Vibrant */}
      {nextShippingDate && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-3 p-3 bg-gradient-to-r from-teal/15 via-primary/10 to-teal/15 border border-teal/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <motion.div 
              className="w-10 h-10 rounded-full bg-gradient-to-br from-teal to-primary flex items-center justify-center"
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Truck className="w-5 h-5 text-white" />
            </motion.div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Next Delivery</p>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-teal" />
                <span className="font-semibold text-sm">{formatShippingDate(nextShippingDate)}</span>
              </div>
              {orderWindowCloseDate && (
                <div className="flex items-center gap-1 mt-1">
                  <Timer className="w-3 h-3 text-coral" />
                  <span className="text-xs text-muted-foreground">
                    Order by: <span className="font-medium text-coral">{formatShippingDate(orderWindowCloseDate)}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Animated Hero Banner Carousel */}
      <motion.section
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="px-4 mt-4"
      >
        <div className="relative overflow-hidden rounded-2xl shadow-lg">
          <AnimatePresence mode="wait">
            {(() => {
              const banner = staticBanners[currentBanner];
              if (!banner) return null;
              return (
                <motion.div
                  key={currentBanner}
                  initial={{ opacity: 0, x: 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                  className={`relative bg-gradient-to-br ${banner.color} cursor-pointer select-none`}
                  style={{ minHeight: '140px' }}
                  onClick={() => setCurrentBanner((prev) => (prev + 1) % staticBanners.length)}
                >
                  {/* Decorative background circles */}
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
                    <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-white/5" />
                    <div className="absolute top-1/2 right-1/3 w-20 h-20 rounded-full bg-white/5 -translate-y-1/2" />
                  </div>

                  <div className="relative z-10 flex items-stretch p-5 gap-4">
                    {/* Left: text content */}
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <motion.span
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.1 }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-white/70 mb-1.5"
                        >
                          <Sparkles className="w-2.5 h-2.5" />
                          {banner.tag}
                        </motion.span>
                        <motion.h2
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2 }}
                          className="text-[22px] font-extrabold text-white leading-tight tracking-tight drop-shadow-sm"
                        >
                          {banner.title}
                        </motion.h2>
                        <motion.p
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.3 }}
                          className="text-white/80 text-xs leading-snug mt-1.5 max-w-[180px]"
                        >
                          {banner.subtitle}
                        </motion.p>
                      </div>
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="flex items-center gap-1 mt-3 text-white/90 text-xs font-semibold"
                      >
                        Shop Now
                        <ChevronRight className="w-3.5 h-3.5" />
                      </motion.div>
                    </div>

                    {/* Right: image card */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.15, type: 'spring', stiffness: 300 }}
                      className="flex-shrink-0 self-center"
                    >
                      <div className={`relative w-[104px] h-[104px] rounded-2xl ${banner.accentColor} ring-2 ${banner.ringColor} backdrop-blur-sm flex flex-col items-center justify-center gap-1 overflow-hidden`}>
                        {/* Inner glow */}
                        <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-2xl" />
                        <motion.span
                          animate={{ y: [-3, 3, -3] }}
                          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                          className="text-5xl relative z-10 drop-shadow-lg"
                        >
                          {banner.icon}
                        </motion.span>
                        <span className="text-base relative z-10 opacity-70">{banner.decorIcon}</span>
                        {/* Corner dot accent */}
                        <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${banner.dotColor} opacity-80`} />
                        <span className={`absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full ${banner.dotColor} opacity-50`} />
                      </div>
                    </motion.div>
                  </div>

                  {/* Bottom indicator strip */}
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10" />
                </motion.div>
              );
            })()}
          </AnimatePresence>

          {/* Banner indicators */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
            {staticBanners.map((_, idx) => (
              <motion.button
                key={idx}
                onClick={(e) => { e.stopPropagation(); setCurrentBanner(idx); }}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === currentBanner ? 'w-5 bg-white' : 'w-1.5 bg-white/40'
                }`}
                whileHover={{ scale: 1.2 }}
              />
            ))}
          </div>
        </div>
      </motion.section>

      {/* Quick Actions - Vibrant */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="px-4 mt-5"
      >
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: TrendingUp, label: 'Trending', color: 'bg-gradient-to-br from-coral/20 to-pink/20 text-coral', activeColor: 'from-coral to-pink', action: 'trending' as QuickAction },
            { icon: Clock, label: 'Recent', color: 'bg-gradient-to-br from-primary/20 to-teal/20 text-primary', activeColor: 'from-primary to-teal', action: 'recent' as QuickAction },
            { icon: Gift, label: 'Deals', color: 'bg-gradient-to-br from-purple/20 to-pink/20 text-purple', activeColor: 'from-purple to-pink', action: 'deals' as QuickAction },
          ].map((item, idx) => (
            <motion.button
              key={item.label}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + idx * 0.1 }}
              onClick={() => handleQuickAction(item.action)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl shadow-sm transition-all ${
                activeQuickAction === item.action 
                  ? `bg-gradient-to-r ${item.activeColor} text-white shadow-lg` 
                  : item.color
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-xs font-medium">{item.label}</span>
            </motion.button>
          ))}
        </div>
      </motion.section>

      {/* Categories with enhanced animations */}
      <motion.section
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="mt-6"
      >
        <div className="flex items-center justify-between px-4 mb-3">
          <h2 className="font-bold text-lg">Categories</h2>
          <motion.button 
            whileHover={{ x: 3 }}
            onClick={() => navigate('/categories')}
            className="text-sm text-primary font-semibold flex items-center gap-1"
          >
            See all
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </div>
        <div className="flex gap-3 overflow-x-auto px-4 no-scrollbar pb-2">
          <motion.div variants={itemVariants}>
            <CategoryCard
              category={{ id: 'all', name: 'All', slug: 'all', productCount: categories.reduce((sum, c) => sum + (c.productCount || 0), 0) }}
              isActive={!selectedCategory && !activeQuickAction}
              onClick={() => {
                setSelectedCategory(null);
                setActiveQuickAction(null);
                setDisplayedProducts(trendingProducts);
                setShowLoadMore(true);
              }}
            />
          </motion.div>
          {categories.map((category, idx) => (
            <motion.div 
              key={category.id} 
              variants={itemVariants}
              custom={idx}
            >
              <CategoryCard
                category={category}
                isActive={false}
                onClick={() => navigate(`/category/${encodeURIComponent(category.name)}`)}
              />
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Featured Products with enhanced animations */}
      {!selectedCategory && !activeQuickAction && featuredProducts.length > 0 && (
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mt-6"
        >
          <div className="flex items-center justify-between px-4 mb-3">
            <div className="flex items-center gap-2">
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Sparkles className="w-5 h-5 text-warning" />
              </motion.div>
              <h2 className="font-bold text-lg">Featured Products</h2>
            </div>
          </div>
          <div className="flex gap-4 overflow-x-auto px-4 no-scrollbar pb-2">
            {featuredProducts.map((product, idx) => (
              <motion.div 
                key={product.id} 
                variants={itemVariants}
                custom={idx}
                whileHover={{ scale: 1.03, y: -5 }}
                className="w-[160px] flex-shrink-0"
              >
                <ProductCard
                  product={product}
                  onClick={() => navigate(`/product/${product.id}`)}
                />
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Trending Products Grid with staggered animations */}
      <motion.section
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="mt-6 px-4"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-lg">
            {activeQuickAction 
              ? activeQuickAction === 'trending' ? 'Trending Products'
                : activeQuickAction === 'recent' ? 'Recently Added'
                : 'Special Deals'
              : selectedCategory || 'Trending Products'}
          </h2>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
            {displayedProducts.length} items
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <ProductCardSkeleton />
                </motion.div>
              ))
            : displayedProducts.map((product, idx) => (
                <motion.div 
                  key={product.id} 
                  variants={itemVariants}
                  custom={idx}
                  whileHover={{ scale: 1.02 }}
                >
                  <ProductCard
                    product={product}
                    onClick={() => navigate(`/product/${product.id}`)}
                  />
                </motion.div>
              ))}
        </div>
        
        {/* Load More Button */}
        {!isLoading && showLoadMore && displayedProducts.length > 0 && !selectedCategory && !activeQuickAction && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 text-center"
          >
            <Button 
              variant="outline" 
              size="lg" 
              onClick={loadMoreProducts}
              disabled={isLoadingMore}
              className="w-full max-w-xs"
            >
              {isLoadingMore ? 'Loading...' : 'Load More Products'}
            </Button>
          </motion.div>
        )}
        
        {!isLoading && displayedProducts.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <p className="text-muted-foreground">No products available</p>
          </motion.div>
        )}
      </motion.section>
    </div>
  );
}
