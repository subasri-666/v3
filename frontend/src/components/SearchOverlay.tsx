import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../hooks/useDebounce';
import api from '../services/api';
import { formatPrice, resolveMediaUrl } from '../utils/format';

interface SuggestionResult {
  products: Array<{
    id: number;
    name: string;
    slug: string;
    price: number;
    category_name?: string | null;
    image?: string | null;
  }>;
  categories: Array<{ id: number; name: string; slug: string }>;
}

export const SearchOverlay: React.FC = () => {
  const { isSearchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SuggestionResult>({ products: [], categories: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const debounced = useDebounce(query, 240);

  useEffect(() => {
    if (isSearchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setResults({ products: [], categories: [] });
    }
  }, [isSearchOpen]);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!debounced.trim()) {
        setResults({ products: [], categories: [] });
        return;
      }
      setLoading(true);
      try {
        const { data } = await api.get<SuggestionResult>('/products/suggestions', {
          params: { q: debounced.trim() },
        });
        setResults(data);
      } catch {
        setResults({ products: [], categories: [] });
      } finally {
        setLoading(false);
      }
    };
    fetchSuggestions();
  }, [debounced]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    navigate(`/shop?search=${encodeURIComponent(query.trim())}`);
  };

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -30, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-x-0 top-0 z-50 bg-[#FAF9F6] border-b border-[#E5E0D6] shadow-2xl"
          >
            <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
              <form onSubmit={handleSubmit} className="relative flex items-center border-b border-[#111111] pb-3">
                <Search className="w-5 h-5 text-[#6E6A63] mr-3 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search silk sarees, ivory gowns, organza, anarkalis…"
                  className="flex-1 bg-transparent text-lg sm:text-xl font-serif text-[#111111] placeholder:text-[#9A948A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-2 text-[#111111] hover:text-[#C8A96A]"
                  aria-label="Close search"
                >
                  <X className="w-5 h-5" />
                </button>
              </form>

              {/* Popular Quick Queries */}
              {!query.trim() && (
                <div className="mt-6">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] mb-3">
                    Trending Searches
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['Obsidian', 'Champagne', 'Silk Sarees', 'Ivory Gown', 'Velvet', 'Organza'].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="px-3.5 py-1.5 text-xs border border-[#E5E0D6] hover:border-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {query.trim() && (
                <div className="mt-6 space-y-5">
                  {loading && (
                    <p className="text-xs tracking-[0.15em] uppercase text-[#6E6A63]">Searching atelier…</p>
                  )}

                  {!loading && results.categories.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] mr-2">
                        Categories:
                      </span>
                      {results.categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/shop?category=${cat.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="text-xs px-3 py-1 bg-[#F2EFE9] hover:bg-[#C8A96A] hover:text-white transition-colors"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  )}

                  {!loading && results.products.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {results.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/product/${p.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-4 p-2 hover:bg-[#F2EFE9] transition-colors"
                        >
                          <img
                            src={resolveMediaUrl(p.image)}
                            alt={p.name}
                            className="w-14 h-18 object-cover object-top bg-[#F2EFE9]"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] uppercase tracking-[0.15em] text-[#6E6A63]">
                              {p.category_name}
                            </p>
                            <p className="font-serif text-base text-[#111111] truncate">{p.name}</p>
                            <p className="text-xs font-medium text-[#111111]">{formatPrice(p.price)}</p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {!loading && results.products.length === 0 && results.categories.length === 0 && (
                    <div className="py-6 text-center text-sm text-[#6E6A63]">
                      No designs matched &ldquo;{query}&rdquo;. Try searching for Silk, Organza, Gown, or Velvet.
                    </div>
                  )}

                  {results.products.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] uppercase font-medium text-[#111111] hover:text-[#C8A96A]"
                    >
                      View all results for &ldquo;{query}&rdquo;
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
