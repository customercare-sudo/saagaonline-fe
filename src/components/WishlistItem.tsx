import { motion } from 'framer-motion';
import { Trash2, ShoppingCart } from 'lucide-react';
import { WishlistItem as WishlistItemType } from '@/lib/api';
import { useWishlist } from '@/contexts/WishlistContext';

interface WishlistItemProps {
  item: WishlistItemType;
}

export function WishlistItem({ item }: WishlistItemProps) {
  const { removeFromWishlist, moveToCart } = useWishlist();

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
          ${item.product?.price?.toFixed(2)}
        </p>
      </div>

      <div className="flex flex-col items-end justify-between">
        <button
          onClick={() => removeFromWishlist(item.productId)}
          aria-label="Remove from wishlist"
          className="w-7 h-7 grid place-items-center rounded-lg text-[#F0526B] hover:bg-[#F0526B]/10"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          onClick={() => moveToCart(item.productId, 1)}
          aria-label="Move to cart"
          className="v3-add-btn shrink-0 w-9 h-9"
        >
          <ShoppingCart className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
