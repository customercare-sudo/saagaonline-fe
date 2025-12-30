import { motion } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { CartItem as CartItemType } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { Button } from './ui/button';

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart } = useCart();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className="flex gap-4 p-4 bg-card rounded-2xl shadow-card"
    >
      <div className="w-20 h-20 rounded-xl overflow-hidden bg-secondary/50 flex-shrink-0">
        {item.product?.imageUrl ? (
          <img
            src={item.product.imageUrl}
            alt={item.product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
            No Image
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm line-clamp-2">{item.product?.name}</h3>
        <p className="text-xs text-muted-foreground mt-1">
          {item.product?.weight} {item.product?.unit}
        </p>
        <p className="font-bold text-primary mt-2">
          ${item.subtotal?.toFixed(2) || (item.product?.price * item.quantity).toFixed(2)}
        </p>
      </div>

      <div className="flex flex-col items-end justify-between">
        <Button
          size="iconSm"
          variant="ghost"
          onClick={() => removeFromCart(item.productId)}
          className="text-destructive hover:text-destructive hover:bg-destructive/10"
        >
          <Trash2 className="w-4 h-4" />
        </Button>

        <div className="flex items-center gap-2">
          <Button
            size="iconSm"
            variant="icon"
            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
          >
            <Minus className="w-4 h-4" />
          </Button>
          <span className="w-6 text-center font-semibold">{item.quantity}</span>
          <Button
            size="iconSm"
            variant="default"
            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
