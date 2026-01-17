import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, MapPin, ChevronRight, Sparkles, TrendingUp, Clock, Gift, Truck, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { CategoryCard } from '@/components/CategoryCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentBanner, setCurrentBanner] = useState(0);
  const [activeQuickAction, setActiveQuickAction] = useState<QuickAction>(null);
  const [nextShippingDate, setNextShippingDate] = useState<string | null>(null);

  // Create banner slides from categories with vibrant colors
  const bannerSlides = useMemo(() => {
    const categoryIcons: Record<string, string> = {
      'Vegetables': '🥬',
      'Fruits': '🍎',
      'Dairy': '🥛',
      'Meat': '🥩',
      'Seafood': '🐟',
      'Bakery': '🍞',
      'Beverages': '🧃',
      'Snacks': '🍿',
      'Frozen': '🧊',
      'Pantry': '🥫',
      'default': '🛒'
    };
    
    const colors = [
      'from-primary via-teal to-primary/80',
      'from-coral via-pink to-coral/80',
      'from-purple via-pink to-purple/80',
    ];

    if (categories.length === 0) {
      return [{ title: 'Welcome', subtitle: 'Shop with us', color: colors[0], icon: '🛒', slug: '' }];
    }
    
    return categories.slice(0, 3).map((cat, idx) => ({
      title: cat.name,
      subtitle: `${cat.productCount || 0}+ products`,
      color: colors[idx % colors.length],
      icon: categoryIcons[cat.name] || categoryIcons['default'],
      slug: cat.slug,
    }));
  }, [categories]);

  // Auto-rotate banners
  useEffect(() => {
    if (bannerSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % bannerSlides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [bannerSlides.length]);

  useEffect(() => {
    loadData();
    loadShippingDate();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      loadProductsByCategory(selectedCategory);
      setActiveQuickAction(null);
    } else if (!activeQuickAction) {
      loadAllProducts();
    }
  }, [selectedCategory]);

  // Filter products with stock > 0 (in stock)
  const filterInStockProducts = (products: Product[]) => {
    return products.filter(p => p.stock > 0);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [categoriesRes, featuredRes, allRes] = await Promise.all([
        categoriesApi.getAll(),
        productsApi.getAll({ featured: true, limit: 10 }),
        productsApi.getAll({ limit: 500 }),
      ]);
      setCategories(categoriesRes.categories || []);
      setFeaturedProducts(filterInStockProducts(featuredRes.products || []));
      setAllProducts(filterInStockProducts(allRes.products || []));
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
      }
    } catch (error) {
      console.error('Failed to load shipping dates:', error);
    }
  };

  const loadProductsByCategory = async (category: string) => {
    try {
      const res = await productsApi.getByCategory(category);
      setAllProducts(filterInStockProducts(res.products || []));
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const loadAllProducts = async () => {
    try {
      const res = await productsApi.getAll({ limit: 500 });
      setAllProducts(filterInStockProducts(res.products || []));
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const handleQuickAction = async (action: QuickAction) => {
    if (action === activeQuickAction) {
      setActiveQuickAction(null);
      setSelectedCategory(null);
      loadAllProducts();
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
      setAllProducts(filterInStockProducts(res.products || []));
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleBannerClick = (idx: number) => {
    const slide = bannerSlides[idx];
    if (slide.slug) {
      setSelectedCategory(slide.title);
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
      {/* Header with dark gradient */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 px-4 pt-4 pb-4 safe-top shadow-xl"
      >
        {/* Decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-primary/20 to-transparent rounded-full -translate-y-24 translate-x-24" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-coral/20 to-transparent rounded-full translate-y-16 -translate-x-16" />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-gradient-to-r from-purple/10 to-pink/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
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
                <div className="absolute inset-0 bg-gradient-to-br from-primary to-teal rounded-xl blur-md opacity-50" />
                <img 
                  src={logo} 
                  alt="Saaga Online" 
                  className="relative w-12 h-12 rounded-xl object-contain aspect-square ring-2 ring-white/20"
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
            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
              <Button variant="ghost" size="icon" className="relative text-white hover:bg-white/10">
                <Bell className="w-5 h-5" />
                <motion.span 
                  className="absolute top-1.5 right-1.5 w-2 h-2 bg-coral rounded-full"
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
              </Button>
            </motion.div>
          </div>

          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary" />
            <Input
              placeholder="Search groceries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 bg-white/10 border-2 border-white/20 focus:border-primary/50 rounded-xl shadow-sm text-white placeholder:text-white/50 backdrop-blur-sm"
            />
          </form>
        </div>
      </motion.header>

      {/* Next Shipping Date Banner - Vibrant */}
      {nextShippingDate && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-3 p-3 bg-gradient-to-r from-teal/15 via-primary/10 to-teal/15 border border-teal/30 rounded-xl flex items-center gap-3"
        >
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
          </div>
          <Button className="bg-gradient-to-r from-coral to-pink text-white border-0 shadow-lg shadow-coral/30 hover:shadow-xl hover:shadow-coral/40" size="sm" onClick={() => navigate('/cart')}>
            Order Now
          </Button>
        </motion.div>
      )}

      {/* Animated Hero Banner Carousel */}
      <motion.section
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="px-4 mt-4"
      >
        <div className="relative overflow-hidden rounded-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentBanner}
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              className={`relative p-5 bg-gradient-to-r ${bannerSlides[currentBanner]?.color || 'from-primary to-primary/80'} cursor-pointer`}
              onClick={() => handleBannerClick(currentBanner)}
            >
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-primary-foreground/80 text-xs font-medium flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Shop Now
                  </motion.p>
                  <motion.h2 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-xl font-bold text-primary-foreground"
                  >
                    {bannerSlides[currentBanner]?.title}
                  </motion.h2>
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-primary-foreground/90 text-sm"
                  >
                    {bannerSlides[currentBanner]?.subtitle}
                  </motion.p>
                </div>
                <motion.div
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="text-5xl"
                >
                  {bannerSlides[currentBanner]?.icon}
                </motion.div>
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Button size="sm" variant="secondary" className="mt-3">
                  Explore
                </Button>
              </motion.div>
            </motion.div>
          </AnimatePresence>
          
          {/* Banner indicators */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {bannerSlides.map((_, idx) => (
              <motion.button
                key={idx}
                onClick={() => setCurrentBanner(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentBanner ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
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
                loadAllProducts();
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
                isActive={selectedCategory === category.name}
                onClick={() => {
                  setSelectedCategory(category.name);
                  setActiveQuickAction(null);
                }}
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
            <motion.button 
              whileHover={{ x: 3 }}
              className="text-sm text-primary font-semibold flex items-center gap-1"
            >
              See all
              <ChevronRight className="w-4 h-4" />
            </motion.button>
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

      {/* All Products Grid with staggered animations */}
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
              : selectedCategory || 'All Products'}
          </h2>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-1 rounded-full">
            {allProducts.length} items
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
            : allProducts.map((product, idx) => (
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
        
        {!isLoading && allProducts.length === 0 && (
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