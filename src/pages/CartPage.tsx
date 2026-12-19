import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Trash2, ArrowRight, AlertCircle } from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import { MIN_ORDER_AMOUNT } from '@/lib/constants';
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
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Cart" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
            <ShoppingCart className="w-10 h-10 text-[#0FB981]" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Sign in to view your cart</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Create an account or sign in to start shopping and save your items.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0 && !isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Cart" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
            <ShoppingCart className="w-10 h-10 text-[#0FB981]" />
          </div>
          {hasError ? (
            <>
              <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Some items are no longer available</h3>
              <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
                Items in your cart are no longer in stock and have been removed. Please clear your cart and add items again.
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={clearCart}>Clear Cart</Button>
                <Button onClick={() => navigate('/')}>Start Shopping</Button>
              </div>
            </>
          ) : (
            <>
              <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Your cart is empty</h3>
              <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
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
    <div className="min-h-screen pb-80" style={{ background: 'var(--sheet)' }}>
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
        className="fixed bottom-16 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-[rgba(7,48,42,.07)] p-4"
      >
        <div className="max-w-lg mx-auto space-y-3">
          {total < MIN_ORDER_AMOUNT && (
            <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-600">
                <span className="font-semibold">Minimum order is ${MIN_ORDER_AMOUNT}</span>
                <span className="block text-[#6D8F89]">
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
              <span className="text-[#6D8F89]">Subtotal</span>
              <span className="font-mono-v3 font-medium text-[#07302A]">${total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-[#6D8F89]">Delivery</span>
              <span className="font-medium text-[#0FB981]">Free</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[rgba(7,48,42,.07)]">
              <span className="font-display font-semibold text-[#07302A]">Total</span>
              <span className="font-mono-v3 font-bold text-lg text-[#07302A]">${total.toFixed(2)}</span>
            </div>
          </div>
          <button
            onClick={() => navigate('/checkout')}
            disabled={total < MIN_ORDER_AMOUNT}
            className="w-full h-12 rounded-xl text-white font-semibold flex items-center justify-center gap-2 transition-transform hover:scale-[1.01] disabled:opacity-40 disabled:hover:scale-100"
            style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)', boxShadow: '0 8px 16px -8px rgba(6,39,74,.9)' }}
          >
            Proceed to Checkout
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
