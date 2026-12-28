import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/collections', label: 'Collections' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export const Navbar: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { setSearchOpen } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[#FAF9F6]/95 backdrop-blur-md shadow-[0_1px_20px_rgba(17,17,17,0.06)] border-b border-[#E5E0D6]'
            : 'bg-[#FAF9F6] border-b border-[#E5E0D6]/70'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-4">
          {/* Mobile menu button + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#111111] hover:text-[#C8A96A] transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="flex items-center gap-2 focus:outline-none">
              <BrandLogo size="md" showTagline />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `luxury-underline text-[11px] tracking-[0.2em] uppercase font-medium transition-colors ${
                    isActive ? 'text-[#111111]' : 'text-[#5C5852] hover:text-[#111111]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.18em] uppercase font-semibold px-3 py-1.5 border border-[#C8A96A]/60 text-[#111111] hover:bg-[#C8A96A] hover:text-white transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-[#111111] hover:text-[#C8A96A] transition-colors"
              aria-label="Search products"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </button>

            <Link
              to={isAuthenticated ? '/account' : '/login'}
              className="p-2 text-[#111111] hover:text-[#C8A96A] transition-colors hidden sm:inline-flex"
              aria-label="Account"
            >
              <User className="w-[19px] h-[19px]" strokeWidth={1.6} />
            </Link>

            <Link
              to="/wishlist"
              className="relative p-2 text-[#111111] hover:text-[#C8A96A] transition-colors"
              aria-label="Wishlist"
            >
              <Heart className="w-[19px] h-[19px]" strokeWidth={1.6} />
              {wishlistItems.length > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C8A96A] text-white text-[9px] font-semibold flex items-center justify-center">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative p-2 text-[#111111] hover:text-[#C8A96A] transition-colors"
              aria-label="Shopping bag"
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.6} />
              <motion.span
                key={cart.item_count}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#111111] text-white text-[9px] font-semibold flex items-center justify-center"
              >
                {cart.item_count}
              </motion.span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] lg:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 280 }}
              className="fixed inset-y-0 left-0 z-50 w-[82vw] max-w-xs bg-[#FAF9F6] shadow-2xl flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E0D6]">
                <BrandLogo size="md" showTagline />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 text-[#111111]"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-5">
                {navLinks.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      `font-serif text-2xl transition-colors ${
                        isActive ? 'text-[#C8A96A]' : 'text-[#111111]'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
                <div className="h-px bg-[#E5E0D6] my-3" />
                <Link
                  to={isAuthenticated ? '/account' : '/login'}
                  className="text-xs tracking-[0.2em] uppercase font-medium text-[#333333] flex items-center gap-3"
                >
                  <User className="w-4 h-4" />
                  {isAuthenticated ? 'My Account' : 'Sign In / Register'}
                </Link>
                <Link
                  to="/orders"
                  className="text-xs tracking-[0.2em] uppercase font-medium text-[#333333]"
                >
                  My Orders
                </Link>
                <Link
                  to="/wishlist"
                  className="text-xs tracking-[0.2em] uppercase font-medium text-[#333333]"
                >
                  Wishlist ({wishlistItems.length})
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="mt-2 inline-flex items-center justify-center gap-2 bg-[#111111] text-white py-3 text-xs tracking-[0.2em] uppercase"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#C8A96A]" />
                    Admin Dashboard
                  </Link>
                )}
              </nav>
              <div className="px-6 py-5 border-t border-[#E5E0D6] text-[10px] tracking-[0.2em] uppercase text-[#6E6A63]">
                Beyond Ordinary. Define Your Style.
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
