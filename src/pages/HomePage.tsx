import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, MapPin, ChevronRight, Sparkles, TrendingUp, Clock, Gift } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { CategoryCard } from '@/components/CategoryCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { productsApi, categoriesApi, Product, Category } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import logo from '@/assets/logo.jpg';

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

const bannerSlides = [
  { title: 'Fresh Vegetables', subtitle: 'Up to 25% off', color: 'from-primary to-primary/80', icon: '🥬' },
  { title: 'Organic Fruits', subtitle: 'New arrivals', color: 'from-accent to-accent/80', icon: '🍎' },
  { title: 'Daily Essentials', subtitle: 'Best prices', color: 'from-warning to-warning/80', icon: '🛒' },
];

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

  // Auto-rotate banners
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % bannerSlides.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      loadProductsByCategory(selectedCategory);
    } else {
      loadAllProducts();
    }
  }, [selectedCategory]);

  // Filter products with stock > 1
  const filterInStockProducts = (products: Product[]) => {
    return products.filter(p => p.stock > 1);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [categoriesRes, featuredRes, allRes] = await Promise.all([
        categoriesApi.getAll(),
        productsApi.getAll({ featured: true, limit: 10 }),
        productsApi.getAll({ limit: 30 }),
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
      const res = await productsApi.getAll({ limit: 30 });
      setAllProducts(filterInStockProducts(res.products || []));
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header with floating animation */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl px-4 pt-4 pb-3 safe-top"
      >
        <div className="flex items-center justify-between mb-4">
          <motion.div 
            className="flex items-center gap-3"
            whileHover={{ scale: 1.02 }}
            transition={{ type: 'spring', stiffness: 400 }}
          >
            <motion.img 
              src={logo} 
              alt="Saaga Online" 
              className="w-14 h-14 rounded-lg object-contain aspect-square bg-white shadow-md"
              whileHover={{ rotate: [0, -5, 5, 0] }}
              transition={{ duration: 0.5 }}
            />
            <div>
              <h1 className="font-bold text-lg leading-tight">Saaga Online</h1>
              <button 
                onClick={() => navigate(isAuthenticated ? '/addresses' : '/auth')}
                className="flex items-center gap-1 text-muted-foreground text-sm hover:text-primary transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-primary" />
                {isAuthenticated ? 'Home' : 'Select Location'}
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
          <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <motion.span 
                className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            </Button>
          </motion.div>
        </div>

        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search groceries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 bg-secondary/50 border-0"
          />
        </form>
      </motion.header>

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
              className={`relative p-5 bg-gradient-to-r ${bannerSlides[currentBanner].color}`}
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
                    Special Offer
                  </motion.p>
                  <motion.h2 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-xl font-bold text-primary-foreground"
                  >
                    {bannerSlides[currentBanner].title}
                  </motion.h2>
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-primary-foreground/90 text-sm"
                  >
                    {bannerSlides[currentBanner].subtitle}
                  </motion.p>
                </div>
                <motion.div
                  animate={{ y: [-5, 5, -5] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="text-5xl"
                >
                  {bannerSlides[currentBanner].icon}
                </motion.div>
              </div>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Button size="sm" variant="secondary" className="mt-3">
                  Shop Now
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

      {/* Quick Actions */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="px-4 mt-5"
      >
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: TrendingUp, label: 'Trending', color: 'bg-accent/10 text-accent' },
            { icon: Clock, label: 'Recent', color: 'bg-primary/10 text-primary' },
            { icon: Gift, label: 'Deals', color: 'bg-warning/10 text-warning' },
          ].map((item, idx) => (
            <motion.button
              key={item.label}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + idx * 0.1 }}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl ${item.color} shadow-sm`}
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
              category={{ id: 'all', name: 'All', slug: 'all', productCount: 0 }}
              isActive={!selectedCategory}
              onClick={() => setSelectedCategory(null)}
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
                onClick={() => setSelectedCategory(category.name)}
              />
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Featured Products with enhanced animations */}
      {!selectedCategory && featuredProducts.length > 0 && (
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
            {selectedCategory || 'All Products'}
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
