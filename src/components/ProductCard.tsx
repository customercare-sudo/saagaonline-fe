import { motion } from 'framer-motion';
import { Plus, Minus, Star } from 'lucide-react';
import { Product } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();
  const { isAuthenticated } = useAuth();

  const cartItem = items.find((item) => item.productId === product.id);
  const quantity = cartItem?.quantity || 0;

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
      onClick={onClick}
      className="bg-card rounded-2xl p-3 shadow-card hover:shadow-elevated transition-all duration-300 cursor-pointer group"
    >
      <div className="relative aspect-square rounded-xl overflow-hidden bg-secondary/50 mb-3">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            No Image
          </div>
        )}
        
        {product.discount && product.discount > 0 && (
          <span className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded-lg">
            -{product.discount}%
          </span>
        )}

        {product.featured && (
          <span className="absolute top-2 right-2 gradient-accent text-accent-foreground text-[10px] font-bold px-2 py-1 rounded-lg">
            Featured
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground font-medium truncate">{product.brand}</p>
        <h3 className="font-semibold text-sm leading-tight line-clamp-2 min-h-[2.5rem]">
          {product.name}
        </h3>
        
        {/* Weight/Unit display */}
        {product.weight && product.unit && (
          <p className="text-xs text-muted-foreground bg-secondary/50 px-2 py-0.5 rounded-md inline-block">
            {product.weight} {product.unit}
          </p>
        )}
        
        <div className="flex items-center gap-1">
          {product.rating && (
            <>
              <Star className="w-3 h-3 fill-warning text-warning" />
              <span className="text-xs font-medium">{product.rating}</span>
              <span className="text-xs text-muted-foreground">({product.reviewCount})</span>
            </>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <div>
            <span className="font-bold text-foreground">
              ${product.price.toFixed(2)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-muted-foreground line-through ml-1.5">
                ${product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          {quantity > 0 ? (
            <div className="flex items-center gap-1">
              <Button
                size="iconSm"
                variant="icon"
                onClick={(e) => handleUpdateQuantity(e, quantity - 1)}
              >
                <Minus className="w-4 h-4" />
              </Button>
              <span className="w-6 text-center font-semibold text-sm">{quantity}</span>
              <Button
                size="iconSm"
                variant="default"
                onClick={(e) => handleUpdateQuantity(e, quantity + 1)}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button size="iconSm" variant="default" onClick={handleAddToCart}>
              <Plus className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
