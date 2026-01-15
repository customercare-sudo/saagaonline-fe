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
  
  // Vibrant color variations for categories
  const colorVariants = [
    'from-primary/10 to-teal/10 hover:from-primary/20 hover:to-teal/20',
    'from-coral/10 to-pink/10 hover:from-coral/20 hover:to-pink/20',
    'from-purple/10 to-pink/10 hover:from-purple/20 hover:to-pink/20',
    'from-teal/10 to-info/10 hover:from-teal/20 hover:to-info/20',
    'from-yellow/10 to-coral/10 hover:from-yellow/20 hover:to-coral/20',
  ];
  
  const colorIndex = category.name.length % colorVariants.length;
  const bgColor = colorVariants[colorIndex];

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-200 min-w-[80px]',
        isActive
          ? 'bg-gradient-to-br from-primary to-teal text-primary-foreground shadow-lg shadow-primary/30'
          : `bg-gradient-to-br ${bgColor} shadow-card hover:shadow-elevated`
      )}
    >
      <motion.span 
        className="text-2xl mb-1"
        animate={isActive ? { scale: [1, 1.1, 1] } : {}}
        transition={{ duration: 1, repeat: Infinity }}
      >
        {emoji}
      </motion.span>
      <span className={cn('text-xs font-semibold truncate max-w-full', isActive ? 'text-primary-foreground' : 'text-foreground')}>
        {category.name}
      </span>
      <span className={cn('text-[10px]', isActive ? 'text-primary-foreground/80' : 'text-muted-foreground')}>
        {category.productCount} items
      </span>
    </motion.button>
  );
}
