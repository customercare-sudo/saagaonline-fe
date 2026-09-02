import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { cartApi, CartItem, CartResponse, Product } from '@/lib/api';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';

interface CartContextType {
  items: CartItem[];
  itemCount: number;
  total: number;
  isLoading: boolean;
  hasError: boolean;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  moveToWishlist: (productId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [itemCount, setItemCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  // Track locally added items when API fails
  const [pendingItems, setPendingItems] = useState<Map<string, { product: Product; quantity: number }>>(new Map());

  const refreshCart = async () => {
    if (!isAuthenticated) {
      setItems([]);
      setItemCount(0);
      setTotal(0);
      setHasError(false);
      return;
    }

    setIsLoading(true);
    try {
      const cart = await cartApi.get();
      setItems(cart.items);
      setItemCount(cart.itemCount);
      setTotal(cart.total);
      setHasError(false);
      setPendingItems(new Map()); // Clear pending items on successful fetch
    } catch (error: any) {
      console.error('Failed to fetch cart:', error);
      setHasError(true);
      
      // Check if it's a product-related error (items no longer exist)
      if (error?.message?.includes('500')) {
        toast.error('Some items in your cart are no longer available and have been removed. Please clear your cart and try again.', {
          duration: 5000,
        });
      }
      
      // Use pending items as fallback if we have them
      if (pendingItems.size > 0) {
        const pendingArray = Array.from(pendingItems.values());
        const pendingCartItems: CartItem[] = pendingArray.map(({ product, quantity }) => ({
          userId: '',
          productId: product.id,
          quantity,
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          product,
          subtotal: product.price * quantity,
        }));
        setItems(pendingCartItems);
        setItemCount(pendingArray.reduce((sum, item) => sum + item.quantity, 0));
        setTotal(pendingArray.reduce((sum, item) => sum + (item.product.price * item.quantity), 0));
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshCart();
  }, [isAuthenticated]);

  const addToCart = async (product: Product, quantity = 1) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to add items to cart');
      return;
    }

    // Snapshot state before optimistic update for rollback
    const prevItems = items;
    const prevItemCount = itemCount;
    const prevTotal = total;
    const existingPending = pendingItems.get(product.id);

    // Optimistically update local state
    const newQuantity = (existingPending?.quantity || 0) + quantity;
    setPendingItems(prev => {
      const updated = new Map(prev);
      updated.set(product.id, { product, quantity: newQuantity });
      return updated;
    });

    setItems(prev => {
      const existingIndex = prev.findIndex(item => item.productId === product.id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
          subtotal: (updated[existingIndex].quantity + quantity) * product.price,
        };
        return updated;
      } else {
        return [...prev, {
          userId: '',
          productId: product.id,
          quantity,
          addedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          product,
          subtotal: product.price * quantity,
        }];
      }
    });
    setItemCount(prev => prev + quantity);
    setTotal(prev => prev + (product.price * quantity));

    try {
      await cartApi.add(product.id, quantity);
      toast.success(`${product.name} added to cart`);
      try {
        await refreshCart();
      } catch {
        // Keep using optimistic state
      }
    } catch (error) {
      toast.error('Failed to add item to cart');
      // Full rollback of all optimistic updates
      setItems(prevItems);
      setItemCount(prevItemCount);
      setTotal(prevTotal);
      setPendingItems(prev => {
        const updated = new Map(prev);
        if (existingPending) {
          updated.set(product.id, existingPending);
        } else {
          updated.delete(product.id);
        }
        return updated;
      });
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    try {
      if (quantity <= 0) {
        await removeFromCart(productId);
        return;
      }
      await cartApi.update(productId, quantity);
      await refreshCart();
    } catch (error) {
      toast.error('Failed to update cart');
    }
  };

  const removeFromCart = async (productId: string) => {
    try {
      await cartApi.remove(productId);
      await refreshCart();
      toast.success('Item removed from cart');
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const clearCart = async () => {
    try {
      await cartApi.clear();
      await refreshCart();
      toast.success('Cart cleared');
    } catch (error) {
      toast.error('Failed to clear cart');
    }
  };

  const moveToWishlist = async (productId: string) => {
    try {
      await cartApi.moveToWishlist(productId);
      await refreshCart();
      toast.success('Moved to wishlist');
    } catch (error) {
      toast.error('Failed to move item to wishlist');
    }
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        total,
        isLoading,
        hasError,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        moveToWishlist,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  return context ?? { items: [], itemCount: 0, total: 0, isLoading: false, hasError: false, addToCart: async () => {}, updateQuantity: async () => {}, removeFromCart: async () => {}, clearCart: async () => {}, moveToWishlist: async () => {}, refreshCart: async () => {} };
}
