import { motion } from 'framer-motion';
import { Minus, Plus, Trash2, Heart } from 'lucide-react';
import { CartItem as CartItemType } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { updateQuantity, removeFromCart, moveToWishlist } = useCart();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -100 }}
      className="v3-card flex gap-3 p-3"
    >
      <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F4F8F7] flex-shrink-0">
        {item.product?.imageUrl ? (
          <img
            src={item.product.imageUrl}
            alt={item.product.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#6D8F89] text-sm">
            No Image
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm line-clamp-2 text-[#07302A]">{item.product?.name}</h3>
        <p className="text-xs text-[#6D8F89] mt-1">
          {item.product?.weight} {item.product?.unit}
        </p>
        <p className="font-mono-v3 font-bold text-[#0FB981] mt-2">
          ${item.subtotal?.toFixed(2) || (item.product?.price * item.quantity).toFixed(2)}
        </p>
      </div>

      <div className="flex flex-col items-end justify-between">
        <div className="flex items-center gap-1">
          <button
            onClick={() => moveToWishlist(item.productId)}
            aria-label="Move to wishlist"
            className="w-7 h-7 grid place-items-center rounded-lg text-[#0FB981] hover:bg-[#0FB981]/10"
          >
            <Heart className="w-4 h-4" />
          </button>
          <button
            onClick={() => removeFromCart(item.productId)}
            className="w-7 h-7 grid place-items-center rounded-lg text-[#F0526B] hover:bg-[#F0526B]/10"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="v3-stepper">
          <button onClick={() => updateQuantity(item.productId, item.quantity - 1)} className="w-6 h-6 grid place-items-center text-[#04241E]">
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-6 text-center font-semibold text-[#04241E]">{item.quantity}</span>
          <button onClick={() => updateQuantity(item.productId, item.quantity + 1)} className="w-6 h-6 grid place-items-center text-[#04241E]">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
