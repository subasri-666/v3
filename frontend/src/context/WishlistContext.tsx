import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_WISHLIST_KEY = 'v3_guest_wishlist_v1';

function readGuestWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface WishlistContextValue {
  items: Product[];
  isWishlisted: (productId: number) => boolean;
  toggleWishlist: (product: Product) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState<Product[]>(() => readGuestWishlist());

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems(readGuestWishlist());
      return;
    }
    try {
      const { data } = await api.get<{ items: Product[] }>('/wishlist');
      setItems(data.items || []);
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshWishlist();
  }, [refreshWishlist]);

  const isWishlisted = useCallback(
    (productId: number) => items.some((p) => p.id === productId),
    [items]
  );

  const toggleWishlist = async (product: Product) => {
    const already = isWishlisted(product.id);
    if (isAuthenticated) {
      try {
        if (already) {
          const { data } = await api.delete<{ items: Product[] }>(`/wishlist/${product.id}`);
          setItems(data.items || []);
          showToast('Removed from wishlist', 'info');
        } else {
          const { data } = await api.post<{ items: Product[] }>('/wishlist', { product_id: product.id });
          setItems(data.items || []);
          showToast('Saved to wishlist');
        }
      } catch (err: any) {
        showToast(err.message, 'error');
      }
      return;
    }

    const current = readGuestWishlist();
    const updated = already
      ? current.filter((p) => p.id !== product.id)
      : [product, ...current.filter((p) => p.id !== product.id)];
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(updated));
    setItems(updated);
    showToast(already ? 'Removed from wishlist' : 'Saved to wishlist', already ? 'info' : 'success');
  };

  return (
    <WishlistContext.Provider value={{ items, isWishlisted, toggleWishlist, refreshWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
