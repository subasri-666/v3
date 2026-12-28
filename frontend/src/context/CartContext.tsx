import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { CartItem, CartState, Product, ProductVariant } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'v3_guest_cart_v1';
const FREE_SHIPPING_THRESHOLD = 2999;
const STANDARD_SHIPPING_FEE = 149;

function computeLocalCart(items: CartItem[]): CartState {
  const subtotal = items.reduce((acc, i) => acc + i.unit_price * i.quantity, 0);
  const total_mrp = items.reduce((acc, i) => acc + i.original_price * i.quantity, 0);
  const shipping_fee = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  return {
    items: items.map((i) => ({ ...i, line_total: i.unit_price * i.quantity })),
    item_count: items.reduce((acc, i) => acc + i.quantity, 0),
    subtotal,
    total_mrp,
    product_savings: Math.max(0, total_mrp - subtotal),
    shipping_fee,
    free_shipping_threshold: FREE_SHIPPING_THRESHOLD,
    total: subtotal + shipping_fee,
  };
}

function readGuestItems(): CartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface CartContextValue {
  cart: CartState;
  isDrawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, variant?: ProductVariant | null, openDrawer?: boolean) => Promise<void>;
  updateQuantity: (itemId: number | string, quantity: number) => Promise<void>;
  removeItem: (itemId: number | string) => Promise<void>;
  clearCartLocal: () => void;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartState>(() => computeLocalCart(readGuestItems()));
  const [isDrawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(computeLocalCart(readGuestItems()));
      return;
    }
    try {
      const { data } = await api.get<CartState>('/cart');
      setCart(data);
    } catch {
      // ignore transiently
    }
  }, [isAuthenticated]);

  // Sync guest cart to backend upon login
  useEffect(() => {
    const syncOnAuth = async () => {
      if (isAuthenticated && token) {
        const guestItems = readGuestItems();
        if (guestItems.length > 0) {
          try {
            const { data } = await api.post<CartState>('/cart/sync', {
              items: guestItems.map((i) => ({
                product_id: i.product_id,
                variant_id: i.variant_id || null,
                quantity: i.quantity,
              })),
            });
            localStorage.removeItem(GUEST_CART_KEY);
            setCart(data);
            return;
          } catch {
            // fall through to fetch
          }
        }
        await refreshCart();
      } else {
        setCart(computeLocalCart(readGuestItems()));
      }
    };
    syncOnAuth();
  }, [isAuthenticated, token, refreshCart]);

  const addToCart = async (
    product: Product,
    quantity = 1,
    variant: ProductVariant | null = null,
    openDrawer = true
  ) => {
    const chosenVariant = variant || (product.variants && product.variants.length > 0 ? product.variants[0] : null);
    if (isAuthenticated) {
      try {
        const { data } = await api.post<CartState>('/cart', {
          product_id: product.id,
          variant_id: chosenVariant?.id || null,
          quantity,
        });
        setCart(data);
        showToast(`${product.name} added to bag`);
        if (openDrawer) setDrawerOpen(true);
      } catch (err: any) {
        showToast(err.message || 'Could not add item to bag', 'error');
      }
      return;
    }

    const existing = readGuestItems();
    const key = `${product.id}-${chosenVariant?.id || 'base'}`;
    const unitPrice = product.price + (chosenVariant?.price_delta || 0);
    const origPrice = product.original_price + (chosenVariant?.price_delta || 0);
    const idx = existing.findIndex((i) => i.id === key);
    if (idx >= 0) {
      existing[idx].quantity = Math.min(20, existing[idx].quantity + quantity);
    } else {
      existing.push({
        id: key,
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        image: product.primary_image || product.images?.[0]?.image_url || null,
        variant_id: chosenVariant?.id || null,
        variant_label: chosenVariant ? [chosenVariant.color, chosenVariant.size].filter(Boolean).join(' / ') || chosenVariant.name : null,
        unit_price: unitPrice,
        original_price: origPrice,
        quantity,
        stock_quantity: chosenVariant?.stock_quantity ?? product.stock_quantity,
        line_total: unitPrice * quantity,
      });
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(existing));
    setCart(computeLocalCart(existing));
    showToast(`${product.name} added to bag`);
    if (openDrawer) setDrawerOpen(true);
  };

  const updateQuantity = async (itemId: number | string, quantity: number) => {
    if (quantity < 1) {
      await removeItem(itemId);
      return;
    }
    if (isAuthenticated && typeof itemId === 'number') {
      try {
        const { data } = await api.put<CartState>(`/cart/${itemId}`, { quantity });
        setCart(data);
      } catch (err: any) {
        showToast(err.message, 'error');
      }
      return;
    }
    const items = readGuestItems().map((i) => (i.id === itemId ? { ...i, quantity: Math.min(20, quantity) } : i));
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    setCart(computeLocalCart(items));
  };

  const removeItem = async (itemId: number | string) => {
    if (isAuthenticated && typeof itemId === 'number') {
      try {
        const { data } = await api.delete<CartState>(`/cart/${itemId}`);
        setCart(data);
        showToast('Item removed from bag', 'info');
      } catch (err: any) {
        showToast(err.message, 'error');
      }
      return;
    }
    const items = readGuestItems().filter((i) => i.id !== itemId);
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    setCart(computeLocalCart(items));
    showToast('Item removed from bag', 'info');
  };

  const clearCartLocal = () => {
    localStorage.removeItem(GUEST_CART_KEY);
    setCart(computeLocalCart([]));
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isDrawerOpen,
        setDrawerOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearCartLocal,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
