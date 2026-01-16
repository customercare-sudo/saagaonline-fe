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
  
  // Vibrant color variations for categories - no white
  const colorVariants = [
    'from-primary/15 to-teal/15 hover:from-primary/25 hover:to-teal/25 border-primary/20',
    'from-coral/15 to-pink/15 hover:from-coral/25 hover:to-pink/25 border-coral/20',
    'from-purple/15 to-pink/15 hover:from-purple/25 hover:to-pink/25 border-purple/20',
    'from-teal/15 to-info/15 hover:from-teal/25 hover:to-info/25 border-teal/20',
    'from-yellow/15 to-coral/15 hover:from-yellow/25 hover:to-coral/25 border-yellow/20',
  ];
  
  const colorIndex = category.name.length % colorVariants.length;
  const bgColor = colorVariants[colorIndex];

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center justify-center p-3 rounded-2xl transition-all duration-200 min-w-[80px] border',
        isActive
          ? 'bg-gradient-to-br from-primary to-teal text-primary-foreground shadow-lg shadow-primary/30 border-primary/50'
          : `bg-gradient-to-br ${bgColor} shadow-sm hover:shadow-md`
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
        {category.productCount !== undefined && category.productCount > 0 
          ? `${category.productCount} items` 
          : 'No items'}
      </span>
    </motion.button>
  );
}
