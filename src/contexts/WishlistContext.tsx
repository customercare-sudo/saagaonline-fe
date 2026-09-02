import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { wishlistApi, WishlistItem, Product } from '@/lib/api';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

interface WishlistContextType {
  items: WishlistItem[];
  itemCount: number;
  isLoading: boolean;
  isInWishlist: (productId: string) => boolean;
  addToWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  moveToCart: (productId: string, quantity?: number) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [itemCount, setItemCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const refreshWishlist = async () => {
    if (!isAuthenticated) {
      setItems([]);
      setItemCount(0);
      return;
    }

    setIsLoading(true);
    try {
      const wishlist = await wishlistApi.get();
      setItems(wishlist.items);
      setItemCount(wishlist.itemCount ?? wishlist.items.length);
    } catch (error) {
      console.error('Failed to fetch wishlist:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshWishlist();
  }, [isAuthenticated]);

  const isInWishlist = (productId: string) => items.some((item) => item.productId === productId);

  const addToWishlist = async (product: Product) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save items to your wishlist');
      return;
    }
    if (isInWishlist(product.id)) return;

    const prevItems = items;
    setItems((prev) => [...prev, { userId: '', productId: product.id, addedAt: new Date().toISOString(), product }]);
    setItemCount((prev) => prev + 1);

    try {
      await wishlistApi.add(product.id);
      toast.success(`${product.name} saved to wishlist`);
    } catch (error) {
      toast.error('Failed to add item to wishlist');
      setItems(prevItems);
      setItemCount(prevItems.length);
    }
  };

  const removeFromWishlist = async (productId: string) => {
    const prevItems = items;
    setItems((prev) => prev.filter((item) => item.productId !== productId));
    setItemCount((prev) => Math.max(0, prev - 1));

    try {
      await wishlistApi.remove(productId);
    } catch (error) {
      toast.error('Failed to remove item from wishlist');
      setItems(prevItems);
      setItemCount(prevItems.length);
    }
  };

  const clearWishlist = async () => {
    try {
      await wishlistApi.clear();
      await refreshWishlist();
      toast.success('Wishlist cleared');
    } catch (error) {
      toast.error('Failed to clear wishlist');
    }
  };

  const moveToCart = async (productId: string, quantity = 1) => {
    try {
      await wishlistApi.moveToCart(productId, quantity);
      await refreshWishlist();
      toast.success('Moved to cart');
    } catch (error) {
      toast.error('Failed to move item to cart');
    }
  };

  return (
    <WishlistContext.Provider
      value={{ items, itemCount, isLoading, isInWishlist, addToWishlist, removeFromWishlist, clearWishlist, moveToCart, refreshWishlist }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  return (
    context ?? {
      items: [],
      itemCount: 0,
      isLoading: false,
      isInWishlist: () => false,
      addToWishlist: async () => {},
      removeFromWishlist: async () => {},
      clearWishlist: async () => {},
      moveToCart: async () => {},
      refreshWishlist: async () => {},
    }
  );
}
