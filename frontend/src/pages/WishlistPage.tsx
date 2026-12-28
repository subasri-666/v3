import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { formatPrice, resolveMediaUrl } from '../utils/format';

export const WishlistPage: React.FC = () => {
  const { items, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="mb-10">
        <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Curated Favourites</p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">
          My Wishlist ({items.length})
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center bg-white border border-dashed border-[#D9D2C5] space-y-4">
          <Heart className="w-11 h-11 mx-auto text-[#C8A96A]" strokeWidth={1.3} />
          <p className="font-serif text-3xl text-[#111111]">Your wishlist is waiting</p>
          <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
            Save your favourite silk drapes and couture silhouettes here to revisit anytime.
          </p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
          >
            Explore Shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {items.map((product) => (
            <div key={product.id} className="bg-white border border-[#E5E0D6] flex flex-col">
              <Link
                to={`/product/${product.slug}`}
                className="aspect-[3/4] overflow-hidden bg-[#F2EFE9]"
              >
                <img
                  src={resolveMediaUrl(product.primary_image || product.images?.[0]?.image_url)}
                  alt={product.name}
                  className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <Link
                    to={`/product/${product.slug}`}
                    className="font-serif text-lg text-[#111111] line-clamp-1 hover:text-[#C8A96A]"
                  >
                    {product.name}
                  </Link>
                  <p className="text-sm font-semibold text-[#111111] mt-1">
                    {formatPrice(product.price)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await addToCart(product, 1);
                    }}
                    className="flex-1 py-2.5 bg-[#111111] text-white text-[10px] tracking-[0.16em] uppercase hover:bg-[#C8A96A] transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> Move to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    className="w-9 border border-[#D9D2C5] flex items-center justify-center text-[#6E6A63] hover:text-rose-700 hover:border-rose-300"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
