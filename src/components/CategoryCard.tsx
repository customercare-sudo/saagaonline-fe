import { motion } from 'framer-motion';
import { Category } from '@/lib/api';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
  category: Category;
  onClick?: () => void;
  isActive?: boolean;
}

const categoryEmojis: Record<string, string> = {
  'Rice': '🍚',
  'Lentils': '🫘',
  'Spices': '🌶️',
  'Oil': '🫒',
  'Flour': '🌾',
  'Snacks': '🍿',
  'Beverages': '🥤',
  'Dairy': '🥛',
  'Vegetables': '🥬',
  'Fruits': '🍎',
  'Meat': '🥩',
  'Seafood': '🦐',
};

export function CategoryCard({ category, onClick, isActive }: CategoryCardProps) {
  const emoji = categoryEmojis[category.name] || '📦';

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-200 min-w-[80px]',
        isActive
          ? 'gradient-primary text-primary-foreground shadow-glow'
          : 'bg-card shadow-card hover:shadow-elevated'
      )}
    >
      <span className="text-2xl mb-1">{emoji}</span>
      <span className={cn('text-xs font-semibold truncate max-w-full', isActive ? 'text-primary-foreground' : 'text-foreground')}>
        {category.name}
      </span>
      <span className={cn('text-[10px]', isActive ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
        {category.productCount} items
      </span>
    </motion.button>
  );
}
