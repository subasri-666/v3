import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { resolveMediaUrl } from '../utils/format';

export const CollectionsPage: React.FC = () => {
  const { collections, categories } = useStore();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-20">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
          Editorial Capsules
        </p>
        <h1 className="font-serif text-4xl sm:text-6xl text-[#111111]">
          Our Collections
        </h1>
        <p className="text-sm text-[#6E6A63] leading-relaxed">
          Each V³ capsule is conceived as a cohesive study in drape, texture, and restrained gold
          craftsmanship.
        </p>
      </div>

      {/* Curated Collections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {collections.map((col, idx) => (
          <motion.div
            key={col.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: idx * 0.08 }}
          >
            <Link
              to={`/shop${col.filter_query ? `?${col.filter_query}` : ''}`}
              className="group block bg-white border border-[#E5E0D6] overflow-hidden"
            >
              <div className="aspect-[16/11] overflow-hidden bg-[#F2EFE9]">
                <img
                  src={resolveMediaUrl(col.image_url)}
                  alt={col.title}
                  className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-7 flex items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="font-serif text-3xl text-[#111111]">{col.title}</h2>
                  <p className="text-xs text-[#6E6A63] leading-relaxed max-w-md">
                    {col.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111] group-hover:text-[#C8A96A] shrink-0">
                  Explore <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* By Category */}
      <div className="space-y-10 pt-10 border-t border-[#E5E0D6]">
        <div className="text-center space-y-2">
          <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
            Browse By Craft
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#111111]">
            Shop By Category
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group space-y-3 text-center"
            >
              <div className="aspect-[3/4] overflow-hidden bg-[#F2EFE9]">
                <img
                  src={resolveMediaUrl(cat.image_url)}
                  alt={cat.name}
                  className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#111111] group-hover:text-[#C8A96A] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-[11px] text-[#6E6A63]">{cat.product_count} designs</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
