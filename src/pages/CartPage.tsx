import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { CartItem } from '@/components/CartItem';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';

export default function CartPage() {
  const navigate = useNavigate();
  const { items, total, itemCount, clearCart, isLoading, hasError } = useCart();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Cart" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center mb-4">
            <ShoppingCart className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-lg mb-2">Sign in to view your cart</h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-6">
            Create an account or sign in to start shopping and save your items.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0 && !isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Cart" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center mb-4">
            <ShoppingCart className="w-10 h-10 text-muted-foreground" />
          </div>
          {hasError ? (
            <>
              <h3 className="font-semibold text-lg mb-2">Some items are no longer available</h3>
              <p className="text-muted-foreground text-sm max-w-xs mb-6">
                Items in your cart are no longer in stock and have been removed. Please clear your cart and add items again.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={clearCart}>Clear Cart</Button>
                <Button onClick={() => navigate('/')}>Start Shopping</Button>
              </div>
            </>
          ) : (
            <>
              <h3 className="font-semibold text-lg mb-2">Your cart is empty</h3>
              <p className="text-muted-foreground text-sm max-w-xs mb-6">
                Looks like you haven't added any items to your cart yet.
              </p>
              <Button onClick={() => navigate('/')}>Start Shopping</Button>
            </>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-56">
      <PageHeader
        title="Cart"
        subtitle={`${itemCount} item${itemCount !== 1 ? 's' : ''}`}
        rightAction={
          items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearCart} className="text-destructive">
              <Trash2 className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )
        }
      />

      {/* Cart Items */}
      <div className="px-4 space-y-3 mt-4">
        <AnimatePresence mode="popLayout">
          {items.map((item) => (
            <CartItem key={item.productId} item={item} />
          ))}
        </AnimatePresence>
      </div>

      {/* Order Summary */}
      <motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border p-4 safe-bottom"
      >
        <div className="max-w-lg mx-auto space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">${total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Delivery</span>
              <span className="font-medium text-success">Free</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border">
              <span className="font-semibold">Total</span>
              <span className="font-bold text-lg">${total.toFixed(2)}</span>
            </div>
          </div>
          <Button
            variant="cart"
            size="xl"
            className="w-full"
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
