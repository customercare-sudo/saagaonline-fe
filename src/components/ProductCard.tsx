import { motion } from 'framer-motion';
import { Plus, Minus, Star, Heart } from 'lucide-react';
import { Product, normalizeProduct, isOnDeal } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';

interface ProductCardProps {
  product: Product;
  onClick?: () => void;
}

export function ProductCard({ product, onClick }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const isFav = isInWishlist(product.id);

  const cartItem = items.find((item) => item.productId === product.id);
  const quantity = cartItem?.quantity || 0;
  const outOfStock = !product.inStock || product.stock <= 0;

  // Products arrive normalized (see normalizeProduct in api.ts): `price` is what
  // the customer pays, `originalPrice` is the struck-through list price.
  const normalized = normalizeProduct(product);
  const displayPrice = normalized.price;
  const originalPrice = isOnDeal(normalized) ? normalized.originalPrice : undefined;
  const hasDiscount = !!originalPrice;
  const discountPercent = hasDiscount
    ? normalized.discount || Math.round((1 - displayPrice / originalPrice!) * 100)
    : 0;

  const tagText = hasDiscount && discountPercent > 0 ? `${discountPercent}% OFF` : product.featured ? 'FEATURED' : null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(normalized);
  };

  const handleUpdateQuantity = (e: React.MouseEvent, newQuantity: number) => {
    e.stopPropagation();
    updateQuantity(product.id, newQuantity);
  };

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="relative rounded-[20px] p-2 pb-3.5 bg-white border border-[rgba(7,48,42,.07)] shadow-[0_4px_12px_-6px_rgba(7,48,42,.25)] hover:shadow-[0_18px_32px_-16px_rgba(7,48,42,.4)] transition-shadow duration-300 cursor-pointer group overflow-hidden"
    >
      <div className="relative h-[122px] rounded-[14px] bg-white grid place-items-center overflow-hidden">
        {outOfStock ? (
          <span
            className="absolute top-2 left-2 z-10 font-mono text-[8.5px] tracking-[.08em] px-2 py-1 rounded-lg text-white font-semibold"
            style={{ background: '#8A8A8A' }}
          >
            OUT OF STOCK
          </span>
        ) : tagText && (
          <span
            className="absolute top-2 left-2 z-10 font-mono text-[8.5px] tracking-[.08em] px-2 py-1 rounded-lg text-white font-semibold"
            style={{ background: 'linear-gradient(120deg,#05473A,#0A3C63)' }}
          >
            {tagText}
          </span>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            isFav ? removeFromWishlist(product.id) : addToWishlist(product);
          }}
          aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
          className={`absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full border-none grid place-items-center transition-colors ${isFav ? 'text-[#F0526B]' : 'text-[#B9CCC8]'}`}
          style={{ background: 'rgba(255,255,255,.9)' }}
        >
          <Heart className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
        </button>
        <img
          src={product.imageUrl || '/placeholder.svg'}
          alt={product.name}
          className={`w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.06] ${outOfStock ? 'opacity-40 grayscale' : ''}`}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = '/placeholder.svg';
          }}
        />
      </div>

      <div className="px-1">
        <p className="mt-2.5 text-[13px] font-bold leading-tight tracking-[-.015em] text-[#07302A] line-clamp-2 min-h-[2.2rem]">
          {product.name}
        </p>
        <p className="mt-0.5 text-[11px] text-[#6D8F89] truncate">
          {product.brand}
          {product.weight && product.unit ? ` · ${product.weight}${product.unit}` : ''}
        </p>

        {product.rating !== undefined && product.rating > 0 && (
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-2.5 h-2.5 fill-yellow text-yellow" />
            <span className="text-[10px] font-medium text-[#6D8F89]">{product.rating}</span>
          </div>
        )}

        <div className="mt-2.5 flex items-center gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden">
            <span className="font-mono text-sm font-semibold text-[#07302A] truncate">${displayPrice.toFixed(2)}</span>
            {originalPrice && originalPrice > displayPrice && (
              <span className="font-mono text-[10.5px] text-[#A6BEBA] line-through shrink-0">${originalPrice.toFixed(2)}</span>
            )}
          </div>

          {outOfStock ? (
            <span className="text-[9.5px] font-semibold text-[#A6BEBA] shrink-0 whitespace-nowrap">Unavailable</span>
          ) : quantity > 0 ? (
            <div className="v3-stepper shrink-0">
              <button onClick={(e) => handleUpdateQuantity(e, quantity - 1)} className="w-5 h-5 grid place-items-center text-[#04241E]">
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-4 text-center text-xs font-bold text-[#04241E]">{quantity}</span>
              <button onClick={(e) => handleUpdateQuantity(e, quantity + 1)} className="w-5 h-5 grid place-items-center text-[#04241E]">
                <Plus className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleAddToCart}
              aria-label={`Add ${product.name} to cart`}
              className="v3-add-btn shrink-0 w-[34px] h-[34px] transition-transform hover:scale-105"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
