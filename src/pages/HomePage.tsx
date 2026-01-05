import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, Bell, MapPin, ChevronRight } from 'lucide-react';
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
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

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

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [categoriesRes, featuredRes, allRes] = await Promise.all([
        categoriesApi.getAll(),
        productsApi.getAll({ featured: true, limit: 6 }),
        productsApi.getAll({ limit: 20 }),
      ]);
      setCategories(categoriesRes.categories || []);
      setFeaturedProducts(featuredRes.products || []);
      setAllProducts(allRes.products || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProductsByCategory = async (category: string) => {
    try {
      const res = await productsApi.getByCategory(category);
      setAllProducts(res.products || []);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  };

  const loadAllProducts = async () => {
    try {
      const res = await productsApi.getAll({ limit: 20 });
      setAllProducts(res.products || []);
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
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl px-4 pt-4 pb-3 safe-top"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Saaga Online" className="w-14 h-14 rounded-lg object-contain aspect-square bg-white shadow-md" />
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
          </div>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full" />
          </Button>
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

      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="px-4 mt-4"
      >
        <div className="relative overflow-hidden rounded-2xl gradient-primary p-4">
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <p className="text-primary-foreground/80 text-xs font-medium">Special Offer</p>
              <h2 className="text-lg font-bold text-primary-foreground">Fresh Vegetables</h2>
              <p className="text-primary-foreground/90 text-xs">Up to 25% off</p>
            </div>
            <Button size="sm" variant="secondary">
              Shop Now
            </Button>
          </div>
        </div>
      </motion.section>

      {/* Categories */}
      <motion.section
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="mt-6"
      >
        <div className="flex items-center justify-between px-4 mb-3">
          <h2 className="font-bold text-lg">Categories</h2>
          <button className="text-sm text-primary font-semibold">See all</button>
        </div>
        <div className="flex gap-3 overflow-x-auto px-4 no-scrollbar pb-2">
          <CategoryCard
            category={{ id: 'all', name: 'All', slug: 'all', productCount: 0 }}
            isActive={!selectedCategory}
            onClick={() => setSelectedCategory(null)}
          />
          {categories.map((category) => (
            <motion.div key={category.id} variants={itemVariants}>
              <CategoryCard
                category={category}
                isActive={selectedCategory === category.name}
                onClick={() => setSelectedCategory(category.name)}
              />
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Featured Products */}
      {!selectedCategory && featuredProducts.length > 0 && (
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mt-6"
        >
          <div className="flex items-center justify-between px-4 mb-3">
            <h2 className="font-bold text-lg">Featured Products</h2>
            <button className="text-sm text-primary font-semibold">See all</button>
          </div>
          <div className="flex gap-4 overflow-x-auto px-4 no-scrollbar pb-2">
            {featuredProducts.map((product) => (
              <motion.div key={product.id} variants={itemVariants} className="w-[160px] flex-shrink-0">
                <ProductCard
                  product={product}
                  onClick={() => navigate(`/product/${product.id}`)}
                />
              </motion.div>
            ))}
          </div>
        </motion.section>
      )}

      {/* All Products Grid */}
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
        </div>
        <div className="grid grid-cols-2 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : allProducts.map((product) => (
                <motion.div key={product.id} variants={itemVariants}>
                  <ProductCard
                    product={product}
                    onClick={() => navigate(`/product/${product.id}`)}
                  />
                </motion.div>
              ))}
        </div>
      </motion.section>
    </div>
  );
}
