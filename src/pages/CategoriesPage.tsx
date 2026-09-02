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

// Category icon circle tints (v3 palette)
const categoryTints = [
  { bg: 'rgba(15,185,129,.1)', fg: '#0FB981' },
  { bg: 'rgba(62,200,245,.12)', fg: '#1B7FA8' },
  { bg: 'rgba(46,125,240,.12)', fg: '#2E7DF0' },
  { bg: 'rgba(184,134,11,.12)', fg: '#B8860B' },
  { bg: 'rgba(240,82,107,.12)', fg: '#F0526B' },
  { bg: 'rgba(79,227,174,.15)', fg: '#0B6E52' },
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
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="All Categories" showBack />
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="All Categories" showBack />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="p-4 grid grid-cols-2 gap-3"
      >
        {categories.map((category, index) => {
          const tint = categoryTints[index % categoryTints.length];
          return (
            <motion.button
              key={category.id}
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate(`/category/${encodeURIComponent(category.name)}`)}
              className="v3-card relative overflow-hidden p-4 text-left transition-all hover:shadow-[0_18px_32px_-16px_rgba(7,48,42,.4)]"
            >
              {/* Icon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-3"
                style={{ background: tint.bg }}
              >
                {categoryIcons[category.name] || '📦'}
              </div>

              {/* Name */}
              <h3 className="font-display font-semibold text-sm line-clamp-2 mb-1 text-[#07302A]">
                {category.name}
              </h3>

              {/* Product count */}
              <p className="text-xs font-mono-v3 text-[#6D8F89]">
                {category.productCount || 0} items
              </p>

              {/* Arrow indicator */}
              <ChevronRight className="absolute bottom-4 right-4 w-4 h-4" style={{ color: tint.fg }} />
            </motion.button>
          );
        })}

        {categories.length === 0 && (
          <div className="col-span-2 flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
              <Package className="w-8 h-8 text-[#0FB981]" />
            </div>
            <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">No categories found</h3>
            <p className="text-[#6D8F89] text-sm">
              Categories will appear here once added.
            </p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
