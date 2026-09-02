import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Minus, Plus, ArrowLeft, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageLoader } from '@/components/LoadingSpinner';
import { productsApi, Product } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useWishlist } from '@/contexts/WishlistContext';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { items, addToCart, updateQuantity } = useCart();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);

  const cartItem = items.find((item) => item.productId === id);
  const quantity = cartItem?.quantity || 0;
  const isFav = product ? isInWishlist(product.id) : false;

  useEffect(() => {
    if (id) {
      loadProduct(id);
    }
  }, [id]);

  const loadProduct = async (productId: string) => {
    setIsLoading(true);
    try {
      const data = await productsApi.getById(productId);
      setProduct(data);
    } catch (error) {
      console.error('Failed to load product:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <PageLoader />;
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <p className="text-lg font-semibold">Product not found</p>
        <Button onClick={() => navigate(-1)} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  const images = product.images?.length ? product.images : [product.imageUrl];

  return (
    <div className="min-h-screen pb-32" style={{ background: 'var(--sheet)' }}>
      {/* Header */}
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between p-4 safe-top"
      >
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 rounded-full grid place-items-center text-white shadow-lg"
          style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </motion.header>

      {/* Product Image */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative aspect-square bg-white"
      >
        <img
          src={images[selectedImage] || '/placeholder.svg'}
          alt={product.name}
          className="w-full h-full object-contain p-8"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = '/placeholder.svg';
          }}
        />

        {/* Image Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={() => setSelectedImage(index)}
                className={`h-2 rounded-full transition-all ${
                  index === selectedImage ? 'w-6' : 'w-2 bg-[#B9CCC8]'
                }`}
                style={index === selectedImage ? { background: 'linear-gradient(140deg,#0FB981,#4FE3AE)' } : undefined}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Product Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="px-4 pt-6"
      >
        {/* Brand & Tags */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm text-[#6D8F89]">{product.brand}</span>
          {product.featured && (
            <span
              className="text-[10px] font-mono-v3 tracking-[.08em] font-semibold text-white px-2 py-0.5 rounded-full"
              style={{ background: 'linear-gradient(120deg,#05473A,#0A3C63)' }}
            >
              FEATURED
            </span>
          )}
        </div>

        {/* Name */}
        <h1 className="font-display text-2xl font-bold mb-2 text-[#07302A] tracking-[-.01em]">{product.name}</h1>

        {/* Rating - only show if rating exists and is greater than 0 */}
        {product.rating !== undefined && product.rating > 0 && (
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-1 px-2 py-1 rounded-full" style={{ background: 'rgba(15,185,129,.1)' }}>
              <Star className="w-4 h-4 fill-[#0FB981] text-[#0FB981]" />
              <span className="text-sm font-semibold text-[#0FB981]">{product.rating}</span>
            </div>
            {product.reviewCount !== undefined && product.reviewCount > 0 && (
              <span className="text-sm text-[#6D8F89]">({product.reviewCount} reviews)</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-3 mb-4">
          <span className="font-mono-v3 text-3xl font-bold text-[#07302A]">${product.price.toFixed(2)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <>
              <span className="font-mono-v3 text-lg text-[#A6BEBA] line-through">
                ${product.originalPrice.toFixed(2)}
              </span>
              <span className="text-sm font-semibold text-[#F0526B] bg-[#F0526B]/10 px-2 py-0.5 rounded-full">
                -{product.discount}%
              </span>
            </>
          )}
        </div>

        {/* Unit Info */}
        <p className="text-sm text-[#6D8F89] mb-4">
          {product.weight} {product.unit} • {product.inStock ? 'In Stock' : 'Out of Stock'}
        </p>

        {/* Description */}
        <div className="mb-6">
          <h3 className="font-display font-semibold mb-2 text-[#07302A]">Description</h3>
          <p className="text-[#6D8F89] text-sm leading-relaxed">{product.description}</p>
        </div>

        {/* Tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {product.tags.map((tag) => (
              <span key={tag} className="text-xs font-medium text-[#07302A] px-3 py-1.5 rounded-full capitalize" style={{ background: 'rgba(15,185,129,.1)' }}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </motion.div>

      {/* Bottom CTA */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="fixed bottom-20 left-0 right-0 p-4 bg-white/95 backdrop-blur-xl border-t border-[rgba(7,48,42,.07)] z-40"
      >
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <button
            onClick={() => (isFav ? removeFromWishlist(product.id) : addToWishlist(product))}
            aria-label={isFav ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`shrink-0 w-12 h-12 rounded-xl border grid place-items-center transition-colors ${isFav ? 'text-[#F0526B] border-[#F0526B]/30 bg-[#F0526B]/10' : 'text-[#6D8F89] border-[rgba(7,48,42,.12)]'}`}
          >
            <Heart className="w-5 h-5" fill={isFav ? 'currentColor' : 'none'} />
          </button>
          {quantity > 0 ? (
            <>
              <div className="v3-stepper !gap-3 !px-4 !py-2 shrink-0">
                <button
                  onClick={() => updateQuantity(product.id, quantity - 1)}
                  className="w-7 h-7 grid place-items-center text-[#04241E]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold text-lg text-[#04241E]">{quantity}</span>
                <button
                  onClick={() => updateQuantity(product.id, quantity + 1)}
                  className="w-7 h-7 grid place-items-center text-[#04241E]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={() => navigate('/cart')}
                className="flex-1 h-12 rounded-xl text-white font-semibold transition-transform hover:scale-[1.01]"
                style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 8px 16px -8px rgba(6,39,74,.9)' }}
              >
                View Cart • ${(product.price * quantity).toFixed(2)}
              </button>
            </>
          ) : (
            <button
              onClick={() => addToCart(product)}
              disabled={!product.inStock}
              className="flex-1 h-12 rounded-xl text-white font-semibold transition-transform hover:scale-[1.01] disabled:opacity-40 disabled:hover:scale-100"
              style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 8px 16px -8px rgba(6,39,74,.9)' }}
            >
              {product.inStock ? 'Add to Cart' : 'Out of Stock'}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
