import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Headphones,
  Instagram,
  Lock,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { QuickViewModal } from '../components/QuickViewModal';
import { resolveMediaUrl } from '../utils/format';

const galleryImages = [
  { src: '/images/obsidian-silk-saree.jpg', alt: 'Obsidian Zari Kanchipuram drape' },
  { src: '/images/champagne-tissue-detail.jpg', alt: 'Champagne tissue embroidery detail' },
  { src: '/images/ivory-couture-gown.jpg', alt: 'Solstice ivory architectural cape gown' },
  { src: '/images/emerald-velvet-anarkali.jpg', alt: 'Verdant emerald velvet anarkali' },
  { src: '/images/burgundy-banarasi-saree.jpg', alt: 'Crimson heirloom Banarasi silk' },
  { src: '/images/gallery-zari.jpg', alt: 'Handwoven antique gold zari craft' },
];

const valueProps = [
  {
    icon: Award,
    title: 'Premium Quality',
    desc: 'Pure mulberry silk, hand-loomed weaves, and museum-grade finishing inspected by master drapers.',
  },
  {
    icon: Sparkles,
    title: 'Unique Designs',
    desc: 'Limited-run architectural silhouettes created in-house — never mass-produced.',
  },
  {
    icon: Lock,
    title: 'Secure Payments',
    desc: 'Encrypted Razorpay checkout with verified signatures plus Cash on Delivery.',
  },
  {
    icon: Headphones,
    title: 'Reliable Support',
    desc: 'Dedicated client concierge for sizing, blouse tailoring, and worldwide tracking.',
  },
  {
    icon: ShoppingBag,
    title: 'Effortless Experience',
    desc: 'Complimentary luxury shipping above ₹2,999 and seamless returns.',
  },
];

export const HomePage: React.FC = () => {
  const { banners, collections, testimonials, settings } = useStore();
  const { showToast } = useToast();
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const [newRes, bestRes] = await Promise.all([
          api.get<{ items: Product[] }>('/products', {
            params: { new_arrival: true, limit: 4, sort: 'newest' },
          }),
          api.get<{ items: Product[] }>('/products', {
            params: { bestseller: true, limit: 4, sort: 'popularity' },
          }),
        ]);
        setNewArrivals(newRes.data.items || []);
        setBestSellers(bestRes.data.items || []);
      } catch {
        // handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const heroBanner = banners.find((b) => b.placement === 'hero') || {
    eyebrow: 'ATELIER CAPSULE 2026',
    title: 'BEYOND ORDINARY.',
    subtitle: 'Discover designs that express your individuality.',
    image_url: '/images/hero-main.jpg',
    cta_label: 'EXPLORE COLLECTION',
    cta_link: '/collections',
    secondary_cta_label: 'SHOP NOW',
    secondary_cta_link: '/shop',
  };

  const promoBanner = banners.find((b) => b.placement === 'promo') || {
    eyebrow: 'LIMITED EDITION DRAPES',
    title: 'YOUR STYLE. YOUR STATEMENT.',
    subtitle: 'Hand-loomed tissue organza and sculptural silhouettes crafted for timeless moments.',
    image_url: '/images/promo-banner.jpg',
    cta_label: 'DISCOVER MORE',
    cta_link: '/shop?trending=true',
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await api.post('/content/newsletter', { email: email.trim() });
      showToast(data.message || 'Subscribed to V³ Journal!');
      setEmail('');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-[#FAF9F6]">
      {/* C. Full-width Luxury Hero Banner */}
      <section className="relative min-h-[78vh] lg:min-h-[86vh] flex items-center overflow-hidden bg-[#181614]">
        <motion.img
          initial={{ scale: 1.07, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          src={resolveMediaUrl(heroBanner.image_url)}
          alt={heroBanner.title}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/15" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-24 w-full">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-6"
          >
            <div className="inline-flex items-center gap-3 text-[11px] tracking-[0.28em] uppercase text-[#DFC896] font-medium">
              <span className="w-8 h-px bg-[#C8A96A]" />
              <span>{heroBanner.eyebrow || 'V³ ATELIER'}</span>
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[78px] text-white font-light leading-[1.03] tracking-[-0.01em]">
              {heroBanner.title}
            </h1>
            <p className="text-base sm:text-lg text-white/85 font-light max-w-lg leading-relaxed">
              {heroBanner.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-4">
              <Link
                to={heroBanner.cta_link || '/collections'}
                className="px-8 py-4 bg-[#C8A96A] text-[#111111] text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-white transition-colors duration-300 inline-flex items-center gap-2.5"
              >
                {heroBanner.cta_label || 'EXPLORE COLLECTION'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={heroBanner.secondary_cta_link || '/shop'}
                className="px-8 py-4 border border-white/70 text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-white hover:text-[#111111] transition-colors duration-300"
              >
                {heroBanner.secondary_cta_label || 'SHOP NOW'}
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Minimal scroll cue */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 text-white/60 text-[10px] tracking-[0.25em] uppercase">
          <span>Scroll</span>
          <span className="w-px h-7 bg-gradient-to-b from-[#C8A96A] to-transparent" />
        </div>
      </section>

      {/* D. Featured Collections */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12"
        >
          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
              Curated Worlds
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#111111] font-normal">
              Featured Collections
            </h2>
          </div>
          <Link
            to="/collections"
            className="luxury-underline text-[11px] tracking-[0.2em] uppercase font-medium text-[#111111] inline-flex items-center gap-2 w-fit"
          >
            View All Collections <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(collections.length > 0 ? collections : []).slice(0, 4).map((col, idx) => (
            <motion.div
              key={col.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: idx * 0.08 }}
            >
              <Link
                to={`/shop${col.filter_query ? `?${col.filter_query}` : ''}`}
                className="group relative block aspect-[3/4] overflow-hidden bg-[#181614]"
              >
                <img
                  src={resolveMediaUrl(col.image_url)}
                  alt={col.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-108"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-2">
                  <h3 className="font-serif text-2xl sm:text-3xl font-normal">{col.title}</h3>
                  <p className="text-xs text-white/75 line-clamp-2 leading-relaxed">
                    {col.description}
                  </p>
                  <span className="inline-flex items-center gap-2 pt-2 text-[10px] tracking-[0.24em] uppercase text-[#DFC896] group-hover:text-white transition-colors">
                    Explore <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* E. New Arrivals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 border-t border-[#E5E0D6]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
              Fresh From The Loom
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#111111] font-normal">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?new_arrival=true&sort=newest"
            className="luxury-underline text-[11px] tracking-[0.2em] uppercase font-medium text-[#111111] inline-flex items-center gap-2 w-fit"
          >
            Shop New Arrivals <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        )}
      </section>

      {/* G. Promotional Editorial Banner */}
      <section className="relative my-16 min-h-[520px] flex items-center overflow-hidden bg-[#111111]">
        <img
          src={resolveMediaUrl(promoBanner.image_url)}
          alt={promoBanner.title}
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/20" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 w-full">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7 }}
            className="max-w-xl space-y-5"
          >
            <p className="text-[11px] tracking-[0.28em] uppercase text-[#DFC896] font-medium">
              {promoBanner.eyebrow || 'THE V³ SIGNATURE'}
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-white font-light leading-[1.08]">
              {promoBanner.title}
            </h2>
            <p className="text-sm sm:text-base text-white/80 font-light leading-relaxed">
              {promoBanner.subtitle}
            </p>
            <div className="pt-3">
              <Link
                to={promoBanner.cta_link || '/shop?trending=true'}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 bg-white text-[#111111] text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] hover:text-white transition-colors duration-300"
              >
                {promoBanner.cta_label || 'DISCOVER MORE'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* F. Best Sellers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
              Collector Favorites
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#111111] font-normal">
              Best Sellers
            </h2>
          </div>
          <Link
            to="/shop?bestseller=true&sort=popularity"
            className="luxury-underline text-[11px] tracking-[0.2em] uppercase font-medium text-[#111111] inline-flex items-center gap-2 w-fit"
          >
            View All Best Sellers <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
            ))}
          </div>
        )}
      </section>

      {/* H. Why Choose V³? */}
      <section className="bg-[#F2EFE9] border-y border-[#E5E0D6] py-20 lg:py-24 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
              The House Promise
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-[#111111]">
              Why Choose V<sup>3</sup>?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {valueProps.map(({ icon: Icon, title, desc }, idx) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="bg-[#FAF9F6] border border-[#E5E0D6] p-6 text-center space-y-3 hover:border-[#C8A96A] transition-colors"
              >
                <div className="w-11 h-11 mx-auto rounded-full bg-[#111111] text-[#C8A96A] flex items-center justify-center">
                  <Icon className="w-5 h-5" strokeWidth={1.6} />
                </div>
                <h3 className="font-serif text-xl text-[#111111]">{title}</h3>
                <p className="text-xs text-[#6E6A63] leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* I. Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
            Client Stories
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-[#111111]">
            Worn & Cherished
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {testimonials.map((t, idx) => (
            <motion.article
              key={t.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="bg-white border border-[#E5E0D6] p-8 flex flex-col justify-between gap-6"
            >
              <div className="space-y-4">
                <div className="flex gap-1">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#C8A96A] text-[#C8A96A]" />
                  ))}
                </div>
                <p className="font-serif text-xl italic text-[#111111] leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-3.5 pt-4 border-t border-[#E5E0D6]">
                {t.avatar_url ? (
                  <img
                    src={resolveMediaUrl(t.avatar_url)}
                    alt={t.customer_name}
                    className="w-11 h-11 rounded-full object-cover border border-[#C8A96A]/40"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#111111] text-[#C8A96A] flex items-center justify-center font-serif text-lg">
                    {t.customer_name[0]}
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#111111]">
                    {t.customer_name}
                  </p>
                  <p className="text-[11px] text-[#6E6A63]">{t.location || 'Verified Collector'}</p>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* J. Instagram / Social Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-10">
          <div className="space-y-1.5">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
              {settings.instagram_handle || '@vcube.atelier'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#111111]">
              As Seen On Instagram
            </h2>
          </div>
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase text-[#111111] hover:text-[#C8A96A] font-medium"
          >
            <Instagram className="w-4 h-4" />
            Follow The Journal
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {galleryImages.map((img, i) => (
            <Link
              key={i}
              to="/shop"
              className="group relative aspect-square overflow-hidden bg-[#F2EFE9]"
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                <Instagram className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* K. Newsletter Subscription */}
      <section className="bg-[#111111] text-white py-20 px-4">
        <div className="max-w-2xl mx-auto text-center space-y-5">
          <p className="text-[11px] tracking-[0.28em] uppercase text-[#C8A96A]">
            The Private List
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl font-light">
            Enter The World of V<sup>3</sup>
          </h2>
          <p className="text-sm text-white/70 max-w-md mx-auto leading-relaxed">
            Receive early access to limited-edition saree capsules, private previews, and 10% off
            your first order.
          </p>
          <form
            onSubmit={handleSubscribe}
            className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto pt-4"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 bg-white/5 border border-white/25 px-5 py-3.5 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#C8A96A]"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="px-8 py-3.5 bg-[#C8A96A] text-[#111111] text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-white transition-colors disabled:opacity-60"
            >
              {subscribing ? 'Joining…' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
