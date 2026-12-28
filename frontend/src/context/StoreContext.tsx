import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { Banner, Category, Collection, SiteSettings, Testimonial } from '../types';

interface StoreContextValue {
  banners: Banner[];
  collections: Collection[];
  testimonials: Testimonial[];
  categories: Category[];
  settings: SiteSettings;
  loaded: boolean;
  isSearchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  refreshStoreContent: () => Promise<void>;
}

const defaultSettings: SiteSettings = {
  announcement_text:
    'WELCOME TO V³ – DISCOVER SOMETHING EXTRAORDINARY. COMPLIMENTARY SHIPPING ABOVE ₹2,999.',
  whatsapp_number: import.meta.env.VITE_WHATSAPP_NUMBER || '',
  free_shipping_threshold: '2999',
  standard_shipping_fee: '149',
  support_email: 'concierge@vcube.studio',
  instagram_handle: '@vcube.atelier',
  razorpay_configured: false,
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);

  const refreshStoreContent = useCallback(async () => {
    try {
      const [homeRes, catRes] = await Promise.all([
        api.get('/content/home'),
        api.get<Category[]>('/categories'),
      ]);
      setBanners(homeRes.data.banners || []);
      setCollections(homeRes.data.collections || []);
      setTestimonials(homeRes.data.testimonials || []);
      setSettings({ ...defaultSettings, ...(homeRes.data.settings || {}) });
      setCategories(catRes.data || []);
    } catch {
      // keep safe defaults if backend is momentarily unreachable
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshStoreContent();
  }, [refreshStoreContent]);

  return (
    <StoreContext.Provider
      value={{
        banners,
        collections,
        testimonials,
        categories,
        settings,
        loaded,
        isSearchOpen,
        setSearchOpen,
        refreshStoreContent,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
