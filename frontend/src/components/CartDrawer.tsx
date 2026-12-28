import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatPrice, resolveMediaUrl } from '../utils/format';

export const CartDrawer: React.FC = () => {
  const { cart, isDrawerOpen, setDrawerOpen, updateQuantity, removeItem } = useCart();
  const remaining = Math.max(0, cart.free_shipping_threshold - cart.subtotal);
  const progress = Math.min(100, (cart.subtotal / cart.free_shipping_threshold) * 100);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 300 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-[#FAF9F6] shadow-2xl flex flex-col border-l border-[#E5E0D6]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E0D6]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#C8A96A]" />
                <h3 className="font-serif text-2xl text-[#111111]">
                  Shopping Bag ({cart.item_count})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 text-[#111111] hover:text-[#C8A96A]"
                aria-label="Close bag"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {cart.items.length > 0 && (
              <div className="px-6 py-3.5 bg-[#F2EFE9] border-b border-[#E5E0D6]">
                <p className="text-[11px] text-[#333333] mb-2">
                  {remaining === 0 ? (
                    <span className="font-medium text-emerald-800">
                      Complimentary luxury shipping unlocked!
                    </span>
                  ) : (
                    <>
                      Add <span className="font-semibold">{formatPrice(remaining)}</span> more for{' '}
                      <span className="font-medium">complimentary shipping</span>.
                    </>
                  )}
                </p>
                <div className="h-1 w-full bg-[#DED8CC] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-[#C8A96A]"
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#E5E0D6]">
              {cart.items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 gap-4">
                  <ShoppingBag className="w-10 h-10 text-[#C8A96A]/70" strokeWidth={1.3} />
                  <p className="font-serif text-2xl text-[#111111]">Your bag is empty</p>
                  <p className="text-xs text-[#6E6A63] max-w-xs">
                    Explore our latest handwoven sarees and architectural couture silhouettes.
                  </p>
                  <Link
                    to="/shop"
                    onClick={() => setDrawerOpen(false)}
                    className="mt-2 px-7 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
                  >
                    Explore Shop
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="py-4 flex gap-4">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={() => setDrawerOpen(false)}
                      className="w-20 h-26 bg-[#F2EFE9] overflow-hidden shrink-0"
                    >
                      <img
                        src={resolveMediaUrl(item.image)}
                        alt={item.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </Link>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/product/${item.slug}`}
                            onClick={() => setDrawerOpen(false)}
                            className="font-serif text-base text-[#111111] leading-snug line-clamp-2 hover:text-[#C8A96A]"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-[#9A948A] hover:text-rose-700 p-1"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {item.variant_label && (
                          <p className="text-[11px] text-[#6E6A63] mt-0.5">{item.variant_label}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <div className="inline-flex items-center border border-[#D9D2C5]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold text-[#111111]">
                          {formatPrice(item.line_total)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {cart.items.length > 0 && (
              <div className="p-6 border-t border-[#E5E0D6] bg-white space-y-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#6E6A63]">
                    <span>Subtotal</span>
                    <span className="text-[#111111] font-medium">{formatPrice(cart.subtotal)}</span>
                  </div>
                  {cart.product_savings > 0 && (
                    <div className="flex justify-between text-xs text-emerald-700">
                      <span>You save</span>
                      <span>-{formatPrice(cart.product_savings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#6E6A63] text-xs">
                    <span>Shipping</span>
                    <span>{cart.shipping_fee === 0 ? 'Complimentary' : formatPrice(cart.shipping_fee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E5E0D6] text-base font-semibold text-[#111111]">
                    <span>Estimated Total</span>
                    <span>{formatPrice(cart.total)}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="py-3 border border-[#111111] text-center text-[11px] tracking-[0.18em] uppercase font-medium text-[#111111] hover:bg-[#F2EFE9] transition-colors"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setDrawerOpen(false)}
                    className="py-3 bg-[#111111] text-white text-center text-[11px] tracking-[0.18em] uppercase font-medium hover:bg-[#C8A96A] transition-colors"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
