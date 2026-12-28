import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import { useStore } from '../context/StoreContext';
import { useDebounce } from '../hooks/useDebounce';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import { QuickViewModal } from '../components/QuickViewModal';

export const ShopPage: React.FC = () => {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [maxPrice, setMaxPrice] = useState<number>(Number(searchParams.get('max_price')) || 30000);
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('in_stock') === 'true');
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  // Sync incoming URL params when clicking header/footer links
  useEffect(() => {
    setCategory(searchParams.get('category') || 'all');
    if (searchParams.get('search') !== null) setSearch(searchParams.get('search') || '');
    if (searchParams.get('sort')) setSort(searchParams.get('sort') || 'newest');
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    const fetchCatalogue = async () => {
      setLoading(true);
      try {
        const params: Record<string, any> = {
          sort,
          page,
          limit: 12,
        };
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
        if (category && category !== 'all') params.category = category;
        if (maxPrice < 30000) params.max_price = maxPrice;
        if (inStockOnly) params.in_stock = true;
        if (searchParams.get('featured') === 'true') params.featured = true;
        if (searchParams.get('bestseller') === 'true') params.bestseller = true;
        if (searchParams.get('new_arrival') === 'true') params.new_arrival = true;
        if (searchParams.get('trending') === 'true') params.trending = true;

        const { data } = await api.get('/products', { params });
        setProducts(data.items || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchCatalogue();
  }, [debouncedSearch, category, sort, maxPrice, inStockOnly, page, searchParams]);

  const clearFilters = () => {
    setSearch('');
    setCategory('all');
    setSort('newest');
    setMaxPrice(30000);
    setInStockOnly(false);
    setPage(1);
    setSearchParams({});
  };

  const activeFlag = searchParams.get('new_arrival')
    ? 'New Arrivals'
    : searchParams.get('bestseller')
    ? 'Best Sellers'
    : searchParams.get('featured')
    ? 'Exclusive Collection'
    : searchParams.get('trending')
    ? 'Trending Designs'
    : null;

  const filterPanel = (
    <div className="space-y-8">
      {/* Search inside filters */}
      <div className="space-y-2.5">
        <label className="text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
          Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#6E6A63] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search designs…"
            className="w-full bg-white border border-[#E5E0D6] pl-9 pr-3 py-2.5 text-xs focus:outline-none focus:border-[#111111]"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-3">
        <h4 className="text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
          Categories
        </h4>
        <ul className="space-y-2">
          <li>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setSearchParams({});
                setPage(1);
              }}
              className={`text-xs transition-colors ${
                category === 'all'
                  ? 'text-[#111111] font-semibold underline underline-offset-4 decoration-[#C8A96A]'
                  : 'text-[#6E6A63] hover:text-[#111111]'
              }`}
            >
              All Designs
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => {
                  setCategory(cat.slug);
                  setSearchParams({ category: cat.slug });
                  setPage(1);
                }}
                className={`text-xs flex items-center justify-between w-full transition-colors ${
                  category === cat.slug
                    ? 'text-[#111111] font-semibold underline underline-offset-4 decoration-[#C8A96A]'
                    : 'text-[#6E6A63] hover:text-[#111111]'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-[10px] text-[#9A948A]">({cat.product_count})</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Range */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
            Max Price
          </h4>
          <span className="text-xs font-medium text-[#111111]">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min={5000}
          max={30000}
          step={1000}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-[#111111]"
        />
        <div className="flex justify-between text-[10px] text-[#6E6A63]">
          <span>₹5,000</span>
          <span>₹30,000+</span>
        </div>
      </div>

      {/* Availability */}
      <div className="space-y-2.5">
        <h4 className="text-[10px] tracking-[0.22em] uppercase font-semibold text-[#111111]">
          Availability
        </h4>
        <label className="flex items-center gap-2.5 text-xs text-[#333333] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-[#111111] w-3.5 h-3.5"
          />
          In stock only
        </label>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full py-2.5 border border-[#D9D2C5] text-[10px] tracking-[0.2em] uppercase hover:border-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
        <p className="text-[11px] tracking-[0.26em] uppercase text-[#A68646] font-medium">
          V³ Boutique Catalogue
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl text-[#111111]">
          {activeFlag ||
            (category !== 'all'
              ? categories.find((c) => c.slug === category)?.name || 'Shop Collection'
              : 'All Designs')}
        </h1>
        <p className="text-sm text-[#6E6A63]">
          Showing {total} curated {total === 1 ? 'creation' : 'creations'} from our atelier.
        </p>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 pb-5 mb-8 border-b border-[#E5E0D6]">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen(true)}
          className="lg:hidden inline-flex items-center gap-2 px-4 py-2 border border-[#111111] text-[11px] tracking-[0.16em] uppercase"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filters
        </button>

        <div className="hidden lg:flex items-center gap-2 text-xs text-[#6E6A63]">
          <span>{total} products</span>
          {(search || category !== 'all' || activeFlag || inStockOnly || maxPrice < 30000) && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-3 text-[#A68646] hover:text-[#111111] underline underline-offset-4"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <label htmlFor="sort" className="text-[10px] tracking-[0.18em] uppercase text-[#6E6A63] hidden sm:inline">
            Sort By
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="bg-white border border-[#E5E0D6] px-3 py-2 text-xs text-[#111111] focus:outline-none focus:border-[#111111]"
          >
            <option value="newest">Newest First</option>
            <option value="popularity">Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
          </select>
        </div>
      </div>

      {/* Main Grid + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        <div className="lg:col-span-9">
          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <div className="py-20 text-center space-y-4 border border-dashed border-[#D9D2C5] bg-white">
              <p className="font-serif text-3xl text-[#111111]">No matching designs found</p>
              <p className="text-sm text-[#6E6A63] max-w-md mx-auto">
                Try adjusting your price range, clearing the search term, or exploring all categories.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-7 py-3 bg-[#111111] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C8A96A] transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-7">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
                ))}
              </div>

              {pages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-14">
                  {Array.from({ length: pages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPage(i + 1)}
                      className={`w-10 h-10 text-xs border transition-colors ${
                        page === i + 1
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white border-[#E5E0D6] hover:border-[#111111]'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div onClick={() => setMobileFiltersOpen(false)} className="flex-1 bg-black/45" />
          <div className="w-80 max-w-[85vw] bg-[#FAF9F6] p-6 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E5E0D6]">
              <h3 className="font-serif text-2xl">Filters</h3>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
};
