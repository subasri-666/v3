import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import api from '../services/api';
import { Product, ProductVariant } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, getWhatsAppUrl, resolveMediaUrl } from '../utils/format';
import { ProductCard } from '../components/ProductCard';

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { settings } = useStore();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Review form
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [authorName, setAuthorName] = useState(user?.full_name || '');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const { data } = await api.get<Product>(`/products/${slug}`);
      setProduct(data);
      const primary = data.images?.[0]?.image_url || data.primary_image || '';
      setActiveImage(primary);
      setSelectedVariant(data.variants?.[0] || null);
      setQuantity(1);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-[3/4] skeleton" />
        <div className="space-y-4">
          <div className="h-4 w-32 skeleton" />
          <div className="h-12 w-3/4 skeleton" />
          <div className="h-8 w-44 skeleton" />
          <div className="h-32 w-full skeleton" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-serif text-4xl text-[#111111]">Design Not Found</h1>
        <p className="text-sm text-[#6E6A63]">
          This piece may have been retired or moved to our private archive.
        </p>
        <Link
          to="/shop"
          className="inline-block px-8 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const price = product.price + (selectedVariant?.price_delta || 0);
  const original = product.original_price + (selectedVariant?.price_delta || 0);
  const availableStock = selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
  const wishlisted = isWishlisted(product.id);
  const waUrl = getWhatsAppUrl(
    settings.whatsapp_number || import.meta.env.VITE_WHATSAPP_NUMBER || '',
    `Hello V³ Atelier, I would like to enquire about "${product.name}" (${window.location.href}).`
  );

  const handleBuyNow = async () => {
    await addToCart(product, quantity, selectedVariant, false);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      await api.post(`/products/${product.id}/reviews`, {
        rating,
        title: reviewTitle.trim() || undefined,
        comment: reviewComment.trim(),
        author_name: isAuthenticated ? user?.full_name : authorName.trim() || 'V³ Client',
      });
      showToast('Thank you for sharing your review!');
      setReviewTitle('');
      setReviewComment('');
      await loadProduct();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Breadcrumbs */}
      <nav className="text-[11px] tracking-[0.14em] uppercase text-[#6E6A63] mb-8 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-[#111111]">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#111111]">Shop</Link>
        {product.category_name && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.category_slug}`} className="hover:text-[#111111]">
              {product.category_name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#111111] truncate">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
        {/* Images */}
        <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
          {product.images.length > 1 && (
            <div className="flex sm:flex-col gap-3 overflow-x-auto sm:w-22 shrink-0">
              {product.images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setActiveImage(img.image_url)}
                  className={`aspect-[3/4] w-18 sm:w-full overflow-hidden border-2 transition-colors shrink-0 ${
                    activeImage === img.image_url
                      ? 'border-[#111111]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveMediaUrl(img.image_url)}
                    alt={img.alt_text || product.name}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 aspect-[3/4] bg-[#F2EFE9] overflow-hidden relative">
            <img
              src={resolveMediaUrl(activeImage)}
              alt={product.name}
              className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-105"
            />
            {product.discount_percentage > 0 && (
              <span className="absolute top-4 left-4 bg-[#111111] text-white text-[10px] tracking-[0.18em] uppercase px-3 py-1.5">
                {product.discount_percentage}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.2em] uppercase text-[#A68646]">
              <span>{product.category_name}</span>
              <span className="text-[#6E6A63]">SKU: {product.sku}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#111111] leading-tight">
              {product.name}
            </h1>
            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < Math.round(product.average_rating)
                        ? 'fill-[#C8A96A] text-[#C8A96A]'
                        : 'text-[#D9D2C5]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-[#6E6A63]">
                {product.average_rating.toFixed(1)} · {product.review_count} reviews
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-5 border-b border-[#E5E0D6]">
            <span className="text-3xl font-semibold text-[#111111]">{formatPrice(price)}</span>
            {original > price && (
              <>
                <span className="text-lg text-[#6E6A63] line-through">{formatPrice(original)}</span>
                <span className="text-xs tracking-[0.1em] uppercase font-medium text-emerald-700">
                  Save {formatPrice(original - price)}
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#4D4944] leading-relaxed">{product.description}</p>

          {/* Availability */}
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                availableStock > 5
                  ? 'bg-emerald-600'
                  : availableStock > 0
                  ? 'bg-amber-500'
                  : 'bg-rose-600'
              }`}
            />
            <span className="font-medium text-[#111111]">
              {availableStock > 5
                ? 'In Stock · Ready to dispatch'
                : availableStock > 0
                ? `Only ${availableStock} left in atelier`
                : 'Currently Sold Out'}
            </span>
          </div>

          {/* Variations */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <p className="text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
                Select Variation:{' '}
                <span className="text-[#A68646] font-normal">{selectedVariant?.name}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((v) => {
                  const active = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id || v.name}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-4 py-2.5 text-xs border flex items-center gap-2 transition-colors ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#D9D2C5] bg-white text-[#333333] hover:border-[#111111]'
                      }`}
                    >
                      {v.color_hex && (
                        <span
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ backgroundColor: v.color_hex }}
                        />
                      )}
                      <span>{v.name}</span>
                      {v.price_delta > 0 && (
                        <span className="text-[10px] opacity-80">
                          (+{formatPrice(v.price_delta)})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#111111] bg-white h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F2EFE9]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  className="w-10 h-full flex items-center justify-center hover:bg-[#F2EFE9]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                disabled={availableStock === 0}
                onClick={() => addToCart(product, quantity, selectedVariant)}
                className="flex-1 h-12 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                {availableStock > 0 ? 'Add to Bag' : 'Sold Out'}
              </button>
              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                aria-label="Toggle wishlist"
                className="w-12 h-12 border border-[#111111] bg-white flex items-center justify-center hover:bg-[#111111] hover:text-white transition-colors"
              >
                <Heart className="w-4 h-4" fill={wishlisted ? '#C8A96A' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              disabled={availableStock === 0}
              onClick={handleBuyNow}
              className="w-full h-12 border border-[#111111] bg-[#C8A96A]/15 text-[#111111] text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] hover:border-[#C8A96A] hover:text-white transition-colors disabled:opacity-50"
            >
              Buy Now
            </button>

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full h-11 border border-[#E5E0D6] bg-white text-[#333333] text-[11px] tracking-[0.18em] uppercase font-medium hover:border-[#111111] flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#C8A96A]" />
                Enquire On WhatsApp
              </a>
            )}
          </div>

          {/* Trust mini-badges */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#E5E0D6] text-xs text-[#5C5852]">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#C8A96A] shrink-0" />
              <span>Free shipping over ₹2,999</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C8A96A] shrink-0" />
              <span>100% Authentic Craft</span>
            </div>
          </div>

          {/* Specifications */}
          <div className="pt-5 border-t border-[#E5E0D6] space-y-3">
            <h3 className="text-[11px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
              Specifications & Care
            </h3>
            <dl className="divide-y divide-[#EFECE6] text-xs">
              {product.fabric && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#6E6A63]">Fabric</dt>
                  <dd className="text-[#111111] font-medium text-right">{product.fabric}</dd>
                </div>
              )}
              {product.craft && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#6E6A63]">Craft</dt>
                  <dd className="text-[#111111] font-medium text-right">{product.craft}</dd>
                </div>
              )}
              {product.occasion && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#6E6A63]">Occasion</dt>
                  <dd className="text-[#111111] font-medium text-right">{product.occasion}</dd>
                </div>
              )}
              {product.care_instructions && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#6E6A63]">Care</dt>
                  <dd className="text-[#111111] font-medium text-right">{product.care_instructions}</dd>
                </div>
              )}
              {product.specifications &&
                Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="py-2 flex justify-between gap-4">
                    <dt className="text-[#6E6A63]">{k}</dt>
                    <dd className="text-[#111111] font-medium text-right">{String(v)}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-20 pt-14 border-t border-[#E5E0D6] grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-5">
          <div className="space-y-1">
            <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Share Your Story</p>
            <h2 className="font-serif text-3xl text-[#111111]">Write A Review</h2>
          </div>
          <form onSubmit={handleReviewSubmit} className="bg-white border border-[#E5E0D6] p-6 space-y-4">
            <div>
              <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] mb-2">
                Rating
              </label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? 'fill-[#C8A96A] text-[#C8A96A]' : 'text-[#D9D2C5]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            {!isAuthenticated && (
              <input
                type="text"
                required
                placeholder="Your name"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full border border-[#E5E0D6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            )}
            <input
              type="text"
              placeholder="Headline (optional)"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              className="w-full border border-[#E5E0D6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
            <textarea
              required
              rows={4}
              placeholder="How did the fabric, drape, and finish feel?"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full border border-[#E5E0D6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors"
            >
              {submittingReview ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <h2 className="font-serif text-3xl text-[#111111]">
            Client Reviews ({product.reviews?.length || 0})
          </h2>
          {product.reviews && product.reviews.length > 0 ? (
            <div className="space-y-4">
              {product.reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E5E0D6] p-6 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#111111]">{rev.author_name}</span>
                      {rev.is_verified_purchase && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#6E6A63]">{formatDate(rev.created_at)}</span>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < rev.rating ? 'fill-[#C8A96A] text-[#C8A96A]' : 'text-[#D9D2C5]'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && <p className="font-serif text-lg text-[#111111]">{rev.title}</p>}
                  <p className="text-sm text-[#4D4944] leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#6E6A63]">No reviews yet. Be the first to review this piece.</p>
          )}
        </div>
      </section>

      {/* Related Products */}
      {product.related_products && product.related_products.length > 0 && (
        <section className="mt-20 pt-14 border-t border-[#E5E0D6]">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-[11px] tracking-[0.24em] uppercase text-[#A68646]">Curated Pairing</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#111111]">You May Also Love</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {product.related_products.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
