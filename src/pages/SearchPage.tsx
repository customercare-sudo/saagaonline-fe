import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search as SearchIcon, X, TrendingUp } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { productsApi, Product } from '@/lib/api';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<Product[]>([]);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestLoading, setIsSuggestLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
    // warm the full-catalog cache immediately so typing doesn't hit a cold multi-second fetch
    productsApi.getAllCached().catch(() => {});
  }, []);

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Autosuggest as user types
  useEffect(() => {
    if (query.trim().length < 1) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const debounce = setTimeout(async () => {
      setIsSuggestLoading(true);
      try {
        const productSuggestions = await productsApi.searchLocal(query.trim(), 8);
        setSuggestions(productSuggestions);
        if (productSuggestions.length > 0) setShowSuggestions(true);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSuggestLoading(false);
      }
    }, 200);

    return () => clearTimeout(debounce);
  }, [query]);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setHasSearched(true);
    setShowSuggestions(false);
    try {
      const results = await productsApi.searchLocal(searchQuery.trim());
      setProducts(results);
    } catch {
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
    setSearchParams({ q: searchQuery.trim() });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const clearSearch = () => {
    setQuery('');
    setProducts([]);
    setSuggestions([]);
    setHasSearched(false);
    setShowSuggestions(false);
    setSearchParams({});
    inputRef.current?.focus();
  };

  const handleSuggestionClick = (product: Product) => {
    setShowSuggestions(false);
    navigate(`/product/${product.id}`);
  };

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      {/* Search Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 safe-top"
      >
        <div ref={containerRef} className="relative">
          {/* v3-header's overflow:hidden (for the decorative gradient) must not wrap
              the dropdown below, or it clips it — so this box only contains the form. */}
          <div className="v3-header px-4 py-4">
            <form onSubmit={handleSubmit} className="relative flex gap-2">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8FB6B0]" />
                <Input
                  ref={inputRef}
                  placeholder="Search products..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => suggestions.length > 0 && !hasSearched && setShowSuggestions(true)}
                  className="pl-12 pr-10 bg-white/10 border-0 text-white placeholder:text-[#8FB6B0] focus-visible:ring-[#4FE3AE]"
                  autoFocus
                />
                {isSuggestLoading && !hasSearched && (
                  <div className="absolute right-10 top-1/2 -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  </div>
                )}
                {query && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8FB6B0] hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                disabled={!query.trim()}
                className="text-[#04241E] font-semibold hover:opacity-90 disabled:opacity-40"
                style={{ background: 'linear-gradient(140deg,#0FB981,#4FE3AE)' }}
              >
                Search
              </Button>
            </form>
          </div>

          {/* Autosuggest Dropdown */}
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="v3-card absolute top-full left-4 right-4 mt-2 overflow-hidden z-50"
              >
                <div className="p-2">
                  <p className="text-xs text-[#6D8F89] px-2 py-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Suggestions
                  </p>
                  {suggestions.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => handleSuggestionClick(product)}
                      className="w-full flex items-center gap-3 p-2 hover:bg-[#0FB981]/10 rounded-lg transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-lg bg-[#F4F8F7] overflow-hidden flex-shrink-0">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-[#6D8F89]">
                            No img
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate text-[#07302A]">{product.name}</p>
                        <p className="text-xs font-mono-v3 text-[#6D8F89]">${product.price.toFixed(2)}</p>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="border-t border-[rgba(7,48,42,.07)] p-2">
                  <button
                    onClick={() => {
                      setShowSuggestions(false);
                      handleSearch(query);
                    }}
                    className="w-full text-sm text-[#0FB981] font-medium py-2 hover:bg-[#0FB981]/10 rounded-lg transition-colors"
                  >
                    See all results for "{query}"
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.header>

      {/* Results */}
      <div className="px-4 mt-4">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : hasSearched ? (
          products.length > 0 ? (
            <>
              <p className="font-mono-v3 text-sm text-[#6D8F89] mb-4">
                {products.length} result{products.length !== 1 ? 's' : ''} for "{searchParams.get('q')}"
              </p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-2 gap-4"
              >
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onClick={() => navigate(`/product/${product.id}`)}
                  />
                ))}
              </motion.div>
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
                <SearchIcon className="w-10 h-10 text-[#0FB981]" />
              </div>
              <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">No results found</h3>
              <p className="text-[#6D8F89] text-sm max-w-xs">
                We couldn't find any products matching "{searchParams.get('q')}". Try a different search term.
              </p>
            </motion.div>
          )
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
              <SearchIcon className="w-10 h-10 text-[#0FB981]" />
            </div>
            <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Search for products</h3>
            <p className="text-[#6D8F89] text-sm max-w-xs">
              Find your favorite groceries by searching for product names, brands, or categories.
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
