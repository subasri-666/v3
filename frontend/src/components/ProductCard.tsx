import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { formatPrice, resolveMediaUrl } from '../utils/format';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const wishlisted = isWishlisted(product.id);
  const inStock = product.stock_quantity > 0;
  const primary = resolveMediaUrl(product.primary_image || product.images?.[0]?.image_url);
  const secondary = resolveMediaUrl(product.secondary_image || product.images?.[1]?.image_url || primary);

  return (
    <div className="group flex flex-col">
      {/* Image Container */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[#F2EFE9]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={primary}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover object-top transition-all duration-700 ease-out group-hover:scale-105 ${
              secondary !== primary ? 'group-hover:opacity-0' : ''
            }`}
          />
          {secondary !== primary && (
            <img
              src={secondary}
              alt={`${product.name} detail`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-0 scale-100 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ease-out"
            />
          )}
        </Link>

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {product.discount_percentage > 0 && (
            <span className="bg-[#111111] text-white text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 font-medium">
              -{product.discount_percentage}%
            </span>
          )}
          {!inStock && (
            <span className="bg-white/95 text-[#111111] border border-[#E5E0D6] text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 font-medium">
              Sold Out
            </span>
          )}
          {inStock && product.is_new_arrival && product.discount_percentage === 0 && (
            <span className="bg-[#C8A96A] text-white text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 font-medium">
              New
            </span>
          )}
        </div>

        {/* Top-right action icons */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product);
            }}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm border transition-all duration-200 ${
              wishlisted
                ? 'bg-[#111111] border-[#111111] text-[#C8A96A]'
                : 'bg-white/85 border-white/60 text-[#111111] hover:bg-[#111111] hover:text-white'
            }`}
          >
            <Heart className="w-4 h-4" fill={wishlisted ? '#C8A96A' : 'none'} strokeWidth={1.6} />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onQuickView(product);
              }}
              aria-label="Quick view"
              className="w-9 h-9 rounded-full bg-white/85 border border-white/60 text-[#111111] hover:bg-[#111111] hover:text-white flex items-center justify-center backdrop-blur-sm opacity-100 lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 transition-all duration-300"
            >
              <Eye className="w-4 h-4" strokeWidth={1.6} />
            </button>
          )}
        </div>

        {/* Hover Add to Bag */}
        <div className="absolute inset-x-3 bottom-3 lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 transition-all duration-300">
          <button
            type="button"
            disabled={!inStock}
            onClick={(e) => {
              e.preventDefault();
              if (inStock) addToCart(product, 1);
            }}
            className={`w-full py-2.5 px-4 text-[10px] tracking-[0.2em] uppercase font-medium flex items-center justify-center gap-2 transition-colors ${
              inStock
                ? 'bg-[#111111]/92 text-white hover:bg-[#C8A96A]'
                : 'bg-white/85 text-[#6E6A63] cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {inStock ? 'Add to Bag' : 'Out of Stock'}
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="pt-4 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] truncate">
            {product.category_name || 'V³ Atelier'}
          </span>
          {!inStock && (
            <span className="text-[10px] text-rose-700 font-medium">Unavailable</span>
          )}
        </div>
        <Link
          to={`/product/${product.slug}`}
          className="block font-serif text-[18px] leading-snug text-[#111111] hover:text-[#A68646] transition-colors line-clamp-1"
        >
          {product.name}
        </Link>
        <div className="flex items-baseline gap-2.5">
          <span className="text-sm font-semibold text-[#111111]">{formatPrice(product.price)}</span>
          {product.original_price > product.price && (
            <>
              <span className="text-xs text-[#6E6A63] line-through">
                {formatPrice(product.original_price)}
              </span>
              <span className="text-[11px] font-medium text-[#A68646]">
                {product.discount_percentage}% OFF
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
