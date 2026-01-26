import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Package, ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { categoriesApi, Category } from '@/lib/api';
import { LoadingSpinner } from '@/components/LoadingSpinner';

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

// Category icons mapping
const categoryIcons: Record<string, string> = {
  'Oils & Ghee': '🛢️',
  'Rice & Grains': '🌾',
  'Lentils & Pulses': '🫘',
  'Spices': '🌶️',
  'Pickles & Condiments': '🥒',
  'Beverages': '☕',
  'Snacks': '🍿',
  'Flours': '🌾',
  'Sweets and Snacks': '🍬',
  'Appalams & Vathals': '🥙',
  'Readymixes & Powders': '📦',
  'Cooking Essentials': '🍳',
  'Sauces, Spreads & Dips': '🥫',
  'Uncategorized': '📦',
};

// Category gradient colors
const categoryColors = [
  'from-amber-500/20 to-orange-500/20 border-amber-500/30',
  'from-emerald-500/20 to-teal-500/20 border-emerald-500/30',
  'from-blue-500/20 to-indigo-500/20 border-blue-500/30',
  'from-purple-500/20 to-pink-500/20 border-purple-500/30',
  'from-rose-500/20 to-red-500/20 border-rose-500/30',
  'from-cyan-500/20 to-sky-500/20 border-cyan-500/30',
  'from-lime-500/20 to-green-500/20 border-lime-500/30',
  'from-yellow-500/20 to-amber-500/20 border-yellow-500/30',
];

export default function CategoriesPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await categoriesApi.getAll();
      setCategories(res.categories || []);
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="All Categories" showBack />
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <PageHeader title="All Categories" showBack />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="p-4 grid grid-cols-2 gap-3"
      >
        {categories.map((category, index) => (
          <motion.button
            key={category.id}
            variants={itemVariants}
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(`/category/${encodeURIComponent(category.name)}`)}
            className={`relative overflow-hidden bg-gradient-to-br ${categoryColors[index % categoryColors.length]} border rounded-2xl p-4 text-left transition-all hover:shadow-md`}
          >
            {/* Icon */}
            <div className="text-3xl mb-3">
              {categoryIcons[category.name] || '📦'}
            </div>

            {/* Name */}
            <h3 className="font-semibold text-sm line-clamp-2 mb-1">
              {category.name}
            </h3>

            {/* Product count */}
            <p className="text-xs text-muted-foreground">
              {category.productCount || 0} items
            </p>

            {/* Arrow indicator */}
            <ChevronRight className="absolute bottom-3 right-3 w-4 h-4 text-muted-foreground" />
          </motion.button>
        ))}

        {categories.length === 0 && (
          <div className="col-span-2 flex flex-col items-center justify-center py-20 text-center">
            <Package className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No categories found</h3>
            <p className="text-muted-foreground text-sm">
              Categories will appear here once added.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
