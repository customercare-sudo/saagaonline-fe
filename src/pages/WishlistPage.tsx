import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { WishlistItem } from '@/components/WishlistItem';
import { Button } from '@/components/ui/button';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/AuthContext';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { items, itemCount, clearWishlist, isLoading } = useWishlist();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Wishlist" showBack />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
            <Heart className="w-10 h-10 text-[#0FB981]" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Sign in to view your wishlist</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Create an account or sign in to save items for later.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0 && !isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Wishlist" showBack />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
            <Heart className="w-10 h-10 text-[#0FB981]" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Your wishlist is empty</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Tap the heart icon on any product to save it here for later.
          </p>
          <Button onClick={() => navigate('/')}>Start Shopping</Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader
        title="Wishlist"
        showBack
        subtitle={`${itemCount} item${itemCount !== 1 ? 's' : ''}`}
        rightAction={
          items.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearWishlist} className="text-destructive">
              <Trash2 className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )
        }
      />

      <div className="px-4 space-y-3 mt-4">
        <AnimatePresence mode="popLayout">
          {items.map((item) => (
            <WishlistItem key={item.productId} item={item} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
