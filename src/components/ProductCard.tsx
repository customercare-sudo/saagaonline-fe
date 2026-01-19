import { motion } from 'framer-motion';
import { Plus, Minus, Star, Percent } from 'lucide-react';
import { Product } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { Button } from './ui/button';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();

  const cartItem = items.find((item) => item.productId === product.id);
  const quantity = cartItem?.quantity || 0;

  // Use API discount fields or fallback to existing logic
  const hasDiscount = product.hasDiscount || (product.discountPercent && product.discountPercent > 0) || (product.discount && product.discount > 0);
  const discountPercent = product.discountPercent || product.discount || 0;
  const displayPrice = product.discountedPrice || product.price;
  const originalPrice = product.originalPrice || (hasDiscount ? product.price : undefined);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product);
  };

  const handleUpdateQuantity = (e: React.MouseEvent, newQuantity: number) => {
    e.stopPropagation();
    updateQuantity(product.id, newQuantity);
  };

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      className="bg-card rounded-xl p-2 shadow-sm hover:shadow-md hover:shadow-primary/10 transition-all duration-300 cursor-pointer group border border-primary/10 hover:border-primary/25"
    >
      <div className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-secondary/50 to-muted/30 mb-2">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
            No Image
          </div>
        )}
        
        {/* Discount Badge */}
        {hasDiscount && discountPercent > 0 && (
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute top-1 left-1 bg-gradient-to-r from-coral to-pink text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-sm flex items-center gap-0.5"
          >
            <Percent className="w-2.5 h-2.5" />
            {discountPercent}% OFF
          </motion.div>
        )}

        {product.featured && (
          <motion.span 
            className="absolute top-1 right-1 bg-gradient-to-r from-purple to-pink text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md shadow-sm"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            ✨
          </motion.span>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-[10px] text-muted-foreground font-medium truncate">{product.brand}</p>
        <h3 className="font-semibold text-xs leading-tight line-clamp-2 min-h-[2rem]">
          {product.name}
        </h3>
        
        {/* Weight/Unit display */}
        {product.weight && product.unit && (
          <p className="text-[10px] text-teal font-medium bg-teal/10 px-1.5 py-0.5 rounded inline-block">
            {product.weight} {product.unit}
          </p>
        )}
        
        {product.rating !== undefined && product.rating > 0 && (
          <div className="flex items-center gap-1">
            <Star className="w-2.5 h-2.5 fill-yellow text-yellow" />
            <span className="text-[10px] font-medium">{product.rating}</span>
          </div>
        )}

        <div className="flex items-center justify-between pt-0.5">
          <div>
            <span className="font-bold text-sm text-foreground">
              ${displayPrice.toFixed(2)}
            </span>
            {originalPrice && originalPrice > displayPrice && (
              <span className="text-[10px] text-muted-foreground line-through ml-1">
                ${originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          {quantity > 0 ? (
            <div className="flex items-center gap-0.5">
              <Button
                size="iconSm"
                variant="icon"
                className="w-6 h-6"
                onClick={(e) => handleUpdateQuantity(e, quantity - 1)}
              >
                <Minus className="w-3 h-3" />
              </Button>
              <span className="w-5 text-center font-semibold text-xs">{quantity}</span>
              <Button
                size="iconSm"
                variant="default"
                className="w-6 h-6"
                onClick={(e) => handleUpdateQuantity(e, quantity + 1)}
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
          ) : (
            <Button size="iconSm" variant="default" className="w-6 h-6" onClick={handleAddToCart}>
              <Plus className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
