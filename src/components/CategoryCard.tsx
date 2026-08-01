import { motion } from 'framer-motion';
import { Category } from '@/lib/api';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
  category: Category;
  onClick?: () => void;
  isActive?: boolean;
}

const categoryImages: Record<string, string> = {
  'Atta & Dhall': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=120&h=120&fit=crop&auto=format',
  'Bakery, Biscuits & Juice': 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=120&h=120&fit=crop&auto=format',
  'Bath & Body': 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=120&h=120&fit=crop&auto=format',
  'Chips & Chocolates': 'https://images.unsplash.com/photo-1599490659213-e2b9527bd087?w=120&h=120&fit=crop&auto=format',
  'Cleaners & Repellents': 'https://images.unsplash.com/photo-1585421514284-efb74c2b69ba?w=120&h=120&fit=crop&auto=format',
  'Instant Food & Snacks': 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=120&h=120&fit=crop&auto=format',
  'Milk & Cereals & Nuts': 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?w=120&h=120&fit=crop&auto=format',
  'Oil & Ghee & Masala': 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=120&h=120&fit=crop&auto=format',
};

const categoryEmojis: Record<string, string> = {
  'Atta & Dhall': '🌾',
  'Bakery, Biscuits & Juice': '🍪',
  'Bath & Body': '🧴',
  'Chips & Chocolates': '🍫',
  'Cleaners & Repellents': '🧹',
  'Instant Food & Snacks': '🍜',
  'Milk & Cereals & Nuts': '🥛',
  'Oil & Ghee & Masala': '🌶️',
};

const colorVariants = [
  'from-primary/15 to-teal/15 border-primary/20',
  'from-coral/15 to-pink/15 border-coral/20',
  'from-purple/15 to-pink/15 border-purple/20',
  'from-teal/15 to-info/15 border-teal/20',
  'from-yellow/15 to-coral/15 border-yellow/20',
];

export function CategoryCard({ category, onClick, isActive }: CategoryCardProps) {
  const imageUrl = category.imageUrl || categoryImages[category.name];
  const emoji = categoryEmojis[category.name] || '📦';
  const colorIndex = category.name.length % colorVariants.length;

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all duration-200 min-w-[70px] border',
        isActive
          ? 'bg-gradient-to-br from-primary to-teal text-primary-foreground shadow-md shadow-primary/30 border-primary/50'
          : `bg-gradient-to-br ${colorVariants[colorIndex]} shadow-sm hover:shadow-md`
      )}
    >
      <div className="w-12 h-12 rounded-lg overflow-hidden flex items-center justify-center bg-white/40 flex-shrink-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={category.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              const el = e.currentTarget;
              el.style.display = 'none';
              el.nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}
        <span className={cn('text-2xl', imageUrl ? 'hidden' : '')}>{emoji}</span>
      </div>
      <span className={cn('text-[10px] font-semibold truncate max-w-full leading-tight', isActive ? 'text-primary-foreground' : 'text-foreground')}>
        {category.name}
      </span>
    </motion.button>
  );
}
