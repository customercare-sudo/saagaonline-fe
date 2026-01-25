import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Minus, Plus, Heart, Share2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageLoader } from '@/components/LoadingSpinner';
import { productsApi, Product } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { items, addToCart, updateQuantity } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);

  const cartItem = items.find((item) => item.productId === id);
  const quantity = cartItem?.quantity || 0;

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
    <div className="min-h-screen bg-background pb-32">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between p-4 safe-top"
      >
        <Button variant="secondary" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex gap-2">
          <Button variant="secondary" size="icon">
            <Heart className="w-5 h-5" />
          </Button>
          <Button variant="secondary" size="icon">
            <Share2 className="w-5 h-5" />
          </Button>
        </div>
      </motion.header>

      {/* Product Image */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative aspect-square bg-secondary/30"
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
                className={`w-2 h-2 rounded-full transition-all ${
                  index === selectedImage ? 'bg-primary w-6' : 'bg-muted-foreground/30'
                }`}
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
          <span className="text-sm text-muted-foreground">{product.brand}</span>
          {product.featured && (
            <span className="text-xs font-semibold gradient-accent text-accent-foreground px-2 py-0.5 rounded-full">
              Featured
            </span>
          )}
        </div>

        {/* Name */}
        <h1 className="text-2xl font-bold mb-2">{product.name}</h1>

        {/* Rating - only show if rating exists and is greater than 0 */}
        {product.rating !== undefined && product.rating > 0 && (
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-1 bg-success/10 px-2 py-1 rounded-full">
              <Star className="w-4 h-4 fill-success text-success" />
              <span className="text-sm font-semibold text-success">{product.rating}</span>
            </div>
            {product.reviewCount !== undefined && product.reviewCount > 0 && (
              <span className="text-sm text-muted-foreground">({product.reviewCount} reviews)</span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="flex items-baseline gap-3 mb-4">
          <span className="text-3xl font-bold">${product.price.toFixed(2)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <>
              <span className="text-lg text-muted-foreground line-through">
                ${product.originalPrice.toFixed(2)}
              </span>
              <span className="text-sm font-semibold text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">
                -{product.discount}%
              </span>
            </>
          )}
        </div>

        {/* Unit Info */}
        <p className="text-sm text-muted-foreground mb-4">
          {product.weight} {product.unit} • {product.inStock ? 'In Stock' : 'Out of Stock'}
        </p>

        {/* Description */}
        <div className="mb-6">
          <h3 className="font-semibold mb-2">Description</h3>
          <p className="text-muted-foreground text-sm leading-relaxed">{product.description}</p>
        </div>

        {/* Tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {product.tags.map((tag) => (
              <span key={tag} className="text-xs bg-secondary px-3 py-1.5 rounded-full capitalize">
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
        className="fixed bottom-20 left-0 right-0 p-4 bg-background/95 backdrop-blur-xl border-t border-border z-40"
      >
        <div className="flex items-center gap-4 max-w-lg mx-auto">
          {quantity > 0 ? (
            <>
              <div className="flex items-center gap-3 bg-secondary rounded-xl px-4 py-2">
                <Button
                  size="iconSm"
                  variant="icon"
                  onClick={() => updateQuantity(product.id, quantity - 1)}
                >
                  <Minus className="w-4 h-4" />
                </Button>
                <span className="w-8 text-center font-bold text-lg">{quantity}</span>
                <Button
                  size="iconSm"
                  variant="default"
                  onClick={() => updateQuantity(product.id, quantity + 1)}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <Button variant="cart" size="lg" className="flex-1" onClick={() => navigate('/cart')}>
                View Cart • ${(product.price * quantity).toFixed(2)}
              </Button>
            </>
          ) : (
            <Button
              variant="cart"
              size="lg"
              className="flex-1"
              onClick={() => addToCart(product)}
              disabled={!product.inStock}
            >
              {product.inStock ? 'Add to Cart' : 'Out of Stock'}
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
