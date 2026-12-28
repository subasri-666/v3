import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, ShoppingBag, Star, X } from 'lucide-react';
import { Product, ProductVariant } from '../types';
import { formatPrice, resolveMediaUrl } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);

  useEffect(() => {
    if (product && product.variants?.length) {
      setSelectedVariant(product.variants[0]);
    } else {
      setSelectedVariant(null);
    }
  }, [product]);

  if (!product) return null;

  const price = product.price + (selectedVariant?.price_delta || 0);
  const original = product.original_price + (selectedVariant?.price_delta || 0);
  const wishlisted = isWishlisted(product.id);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 14 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 bg-[#FAF9F6] w-full max-w-4xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl border border-[#E5E0D6]"
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-9 h-9 bg-white/90 border border-[#E5E0D6] flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
            aria-label="Close quick view"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="aspect-[3/4] md:aspect-auto md:min-h-[500px] bg-[#F2EFE9] overflow-hidden">
            <img
              src={resolveMediaUrl(product.primary_image || product.images?.[0]?.image_url)}
              alt={product.name}
              className="w-full h-full object-cover object-top"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-[10px] tracking-[0.2em] uppercase text-[#6E6A63]">
                <span>{product.category_name || 'V³ Couture'}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-[#111111]">
                  <Star className="w-3 h-3 fill-[#C8A96A] text-[#C8A96A]" />
                  {product.average_rating.toFixed(1)}
                </span>
              </div>

              <h3 className="font-serif text-3xl text-[#111111] leading-tight">
                {product.name}
              </h3>

              <div className="flex items-baseline gap-3">
                <span className="text-xl font-semibold text-[#111111]">{formatPrice(price)}</span>
                {original > price && (
                  <>
                    <span className="text-sm text-[#6E6A63] line-through">{formatPrice(original)}</span>
                    <span className="text-xs text-[#A68646] font-medium">
                      Save {product.discount_percentage}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-[#5C5852] leading-relaxed">
                {product.short_description}
              </p>

              {product.fabric && (
                <div className="text-xs text-[#6E6A63]">
                  <span className="uppercase tracking-[0.15em] text-[#111111] font-medium mr-2">
                    Fabric:
                  </span>
                  {product.fabric}
                </div>
              )}

              {product.variants && product.variants.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] font-medium">
                    Select Option
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v, idx) => {
                      const active = selectedVariant?.id === v.id || (!selectedVariant && idx === 0);
                      return (
                        <button
                          key={v.id || v.name}
                          type="button"
                          onClick={() => setSelectedVariant(v)}
                          className={`px-3.5 py-2 text-xs border transition-colors ${
                            active
                              ? 'border-[#111111] bg-[#111111] text-white'
                              : 'border-[#D9D2C5] text-[#333333] hover:border-[#111111]'
                          }`}
                        >
                          {v.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E5E0D6]">
              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={product.stock_quantity === 0}
                  onClick={async () => {
                    await addToCart(product, 1, selectedVariant);
                    onClose();
                  }}
                  className="flex-1 bg-[#111111] text-white py-3.5 text-[11px] tracking-[0.2em] uppercase font-medium hover:bg-[#C8A96A] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {product.stock_quantity > 0 ? 'Add to Bag' : 'Out of Stock'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  className="w-12 border border-[#111111] flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
                >
                  <Heart className="w-4 h-4" fill={wishlisted ? '#C8A96A' : 'none'} />
                </button>
              </div>
              <Link
                to={`/product/${product.slug}`}
                onClick={onClose}
                className="block text-center text-[11px] tracking-[0.2em] uppercase text-[#111111] hover:text-[#C8A96A] py-2 luxury-underline w-fit mx-auto"
              >
                View Full Product Details
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
