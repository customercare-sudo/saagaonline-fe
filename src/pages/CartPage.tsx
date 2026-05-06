import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Trash2, ArrowRight, AlertCircle } from 'lucide-react';

const MIN_ORDER_AMOUNT = 100;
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
        className="fixed bottom-16 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border p-4"
      >
        <div className="max-w-lg mx-auto space-y-3">
          {total < MIN_ORDER_AMOUNT && (
            <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-600 dark:text-amber-400">
                <span className="font-semibold">Minimum order is ${MIN_ORDER_AMOUNT}</span>
                <span className="block text-muted-foreground">
                  Add ${(MIN_ORDER_AMOUNT - total).toFixed(2)} more to checkout
                </span>
                {/* Progress bar */}
                <div className="mt-2 h-1.5 bg-amber-200/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all"
                    style={{ width: `${Math.min((total / MIN_ORDER_AMOUNT) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}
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
            disabled={total < MIN_ORDER_AMOUNT}
          >
            Proceed to Checkout
            <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
