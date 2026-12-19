import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Loader2, Search as SearchIcon, X } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { Input } from '@/components/ui/input';
import { productsApi, Product, normalizeProducts, isInStock } from '@/lib/api';
import { cn } from '@/lib/utils';

// Keyed by category+subcategory so navigating to a product and back restores
// whatever had already been loaded via "Load More" instead of re-fetching page 1.
const categoryPageCache = new Map<string, { products: Product[]; lastKey: string | null; scrollY?: number }>();

interface Subcategory {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  parentCategoryName?: string;
  productCount?: number;
}

interface SubcategoriesResponse {
  subcategories: Subcategory[];
  count: number;
}

const API_KEY = 'PS6yscP59p41QJb30ZYQGkIhAcVzgCwaSBgEqqne';
const BASE_URL = 'https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev';

export default function CategoryProductsPage() {
  const { category } = useParams<{ category: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Subcategory lives in the URL so back-navigation restores it
  const selectedSubcategory = searchParams.get('sub');

  const [products, setProducts] = useState<Product[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Ref keeps lastKey readable inside loadMore without adding it to
  // useCallback deps (which would recreate loadProducts on every page
  // load and re-trigger the products effect).
  const lastKeyRef = useRef<string | null>(null);
  lastKeyRef.current = lastKey;
  const productsRef = useRef<Product[]>([]);
  productsRef.current = products;
  // Set when a cached list+scroll position is restored on mount; consumed
  // once the restored products have actually rendered so the page can jump
  // back to where the user was instead of resetting to the top.
  const pendingScrollRef = useRef<number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isSuggestLoading, setIsSuggestLoading] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSuggestOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 1) {
      setSuggestions([]);
      setIsSuggestOpen(false);
      return;
    }
    const debounce = setTimeout(async () => {
      setIsSuggestLoading(true);
      try {
        const results = await productsApi.searchLocal(searchQuery.trim(), 8);
        setSuggestions(results);
        setIsSuggestOpen(results.length > 0);
      } catch {
        setSuggestions([]);
      } finally {
        setIsSuggestLoading(false);
      }
    }, 200);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  const loadSubcategories = useCallback(async () => {
    try {
      const decodedCat = category ? decodeURIComponent(category) : '';
      const response = await fetch(
        `${BASE_URL}/subcategories?category=${encodeURIComponent(decodedCat)}`,
        { headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY } }
      );
      if (response.ok) {
        const data: SubcategoriesResponse = await response.json();
        setSubcategories(data.subcategories || []);
      }
    } catch (error) {
      console.error('Failed to load subcategories:', error);
    }
  }, [category]);

  const loadProducts = useCallback(async (append = false) => {
    if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoadingProducts(true);
    }
    try {
      const decodedCat = category ? decodeURIComponent(category) : '';
      const cacheKey = `${decodedCat}::${selectedSubcategory || ''}`;
      const params = new URLSearchParams();
      params.set('category', decodedCat);
      if (selectedSubcategory) {
        params.set('subCategory', selectedSubcategory);
      }
      params.set('limit', selectedSubcategory ? '500' : '50');
      if (append && lastKeyRef.current) {
        params.set('lastKey', lastKeyRef.current);
      }

      const response = await fetch(`${BASE_URL}/products?${params.toString()}`, {
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY }
      });
      if (response.ok) {
        const data = await response.json();
        // Hide out-of-stock items; fold sale prices into `price`.
        const newProducts: Product[] = normalizeProducts(data.products).filter(isInStock);
        const newLastKey = data.lastKey || null;
        let finalProducts: Product[];
        if (append) {
          const existingIds = new Set(productsRef.current.map(p => p.id));
          finalProducts = [...productsRef.current, ...newProducts.filter(p => !existingIds.has(p.id))];
        } else {
          finalProducts = newProducts;
        }
        setProducts(finalProducts);
        setLastKey(newLastKey);
        // Cache the loaded list so a product-detail visit + back navigation
        // restores it instead of refetching page 1 (see requested fix).
        categoryPageCache.set(cacheKey, { products: finalProducts, lastKey: newLastKey });
      }
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingProducts(false);
      setIsLoadingMore(false);
    }
  }, [category, selectedSubcategory]);

  // Reload subcategories only when the category changes
  useEffect(() => {
    if (category) {
      loadSubcategories();
    }
  }, [category, loadSubcategories]);

  // Reload products when category or subcategory changes — but restore from
  // the in-memory cache first, so navigating to a product and back shows the
  // same already-loaded ("Load More") list instead of refetching page 1.
  useEffect(() => {
    if (!category) return;
    const decodedCat = decodeURIComponent(category);
    const cacheKey = `${decodedCat}::${selectedSubcategory || ''}`;
    const cached = categoryPageCache.get(cacheKey);
    if (cached) {
      setProducts(cached.products);
      setLastKey(cached.lastKey);
      setIsLoading(false);
      setIsLoadingProducts(false);
      pendingScrollRef.current = cached.scrollY ?? 0;
    } else {
      setProducts([]);
      setLastKey(null);
      loadProducts();
    }
  }, [category, selectedSubcategory, loadProducts]);

  // Once a restored cached list has actually rendered, jump back to the
  // scroll position the user was at when they left for the product page.
  useEffect(() => {
    // Wait for the restored products to be in the DOM: on mount this effect runs
    // in the same commit as the restore effect, while `products` is still [] —
    // consuming the target then scrolls a near-empty page and loses the position.
    if (pendingScrollRef.current === null || products.length === 0) return;
    const target = pendingScrollRef.current;
    pendingScrollRef.current = null;
    requestAnimationFrame(() => {
      window.scrollTo(0, target);
      // product images settle card heights a moment later; re-apply once
      setTimeout(() => window.scrollTo(0, target), 150);
    });
  }, [products]);

  const goToProduct = (productId: string) => {
    const decodedCat = category ? decodeURIComponent(category) : '';
    const cacheKey = `${decodedCat}::${selectedSubcategory || ''}`;
    categoryPageCache.set(cacheKey, {
      products: productsRef.current,
      lastKey: lastKeyRef.current,
      scrollY: window.scrollY,
    });
    navigate(`/product/${productId}`);
  };

  const handleSubcategorySelect = (name: string | null) => {
    setSearchParams(
      prev => {
        const next = new URLSearchParams(prev);
        if (name === null) {
          next.delete('sub');
        } else {
          next.set('sub', name);
        }
        return next;
      },
      { replace: true }
    );
  };

  const decodedCategory = category ? decodeURIComponent(category) : '';

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title={decodedCategory} showBack />

      <div ref={searchContainerRef} className="relative px-4 py-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchQuery.trim()) {
              setIsSuggestOpen(false);
              navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            }
          }}
          className="relative"
        >
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8FB6B0]" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => suggestions.length > 0 && setIsSuggestOpen(true)}
            className="pl-10 pr-9 bg-white border-[rgba(7,48,42,.12)] rounded-xl"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSuggestions([]);
                setIsSuggestOpen(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8FB6B0] hover:text-[#07302A]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          {isSuggestLoading && (
            <div className="absolute right-9 top-1/2 -translate-y-1/2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8FB6B0]" />
            </div>
          )}
        </form>

        {isSuggestOpen && suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="v3-card absolute top-full left-4 right-4 mt-1 overflow-hidden z-50"
          >
            <div className="p-2">
              {suggestions.map((product) => (
                <button
                  key={product.id}
                  onClick={() => {
                    setIsSuggestOpen(false);
                    setSearchQuery('');
                    navigate(`/product/${product.id}`);
                  }}
                  className="w-full flex items-center gap-3 p-2 hover:bg-[#0FB981]/10 rounded-lg transition-colors text-left"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#F4F8F7] overflow-hidden flex-shrink-0">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[#6D8F89]">No img</div>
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
                  setIsSuggestOpen(false);
                  navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                }}
                className="w-full text-sm text-[#0FB981] font-medium py-2 hover:bg-[#0FB981]/10 rounded-lg transition-colors"
              >
                See all results for "{searchQuery}"
              </button>
            </div>
          </motion.div>
        )}
      </div>

      <div className="flex">
        {/* Left Subcategory Panel */}
        {subcategories.length > 0 && (
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-28 sm:w-36 flex-shrink-0 bg-white border-r border-[rgba(7,48,42,.07)] min-h-[calc(100vh-4rem)]"
          >
            <div className="sticky top-16 py-2">
              {/* All option */}
              <button
                onClick={() => handleSubcategorySelect(null)}
                className={cn(
                  'w-full text-left px-3 py-3 text-sm transition-all border-l-3',
                  !selectedSubcategory
                    ? 'font-semibold'
                    : 'border-l-transparent text-[#6D8F89] hover:bg-[#0FB981]/5'
                )}
                style={!selectedSubcategory ? { background: 'rgba(15,185,129,.1)', borderLeftColor: '#0FB981', color: '#0FB981' } : undefined}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate">All</span>
                  {!selectedSubcategory && (
                    <ChevronRight className="w-4 h-4 flex-shrink-0" />
                  )}
                </div>
              </button>

              {/* Subcategory buttons */}
              {subcategories.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => handleSubcategorySelect(sub.name)}
                  className={cn(
                    'w-full text-left px-3 py-3 text-sm transition-all border-l-3',
                    selectedSubcategory === sub.name
                      ? 'font-semibold'
                      : 'border-l-transparent text-[#6D8F89] hover:bg-[#0FB981]/5'
                  )}
                  style={selectedSubcategory === sub.name ? { background: 'rgba(15,185,129,.1)', borderLeftColor: '#0FB981', color: '#0FB981' } : undefined}
                >
                  <div className="flex items-center justify-between gap-1">
                    {sub.icon && <span className="mr-1">{sub.icon}</span>}
                    <span className="truncate text-xs leading-tight flex-1">{sub.name}</span>
                    {selectedSubcategory === sub.name && (
                      <ChevronRight className="w-4 h-4 flex-shrink-0" />
                    )}
                  </div>
                  {sub.description && (
                    <span className="text-[10px] text-[#6D8F89] line-clamp-1">
                      {sub.description}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.aside>
        )}

        {/* Products Grid */}
        <main className="flex-1 p-4">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : isLoadingProducts ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length > 0 ? (
            <>
              <p className="text-sm text-[#6D8F89] mb-3">
                {products.length} product{products.length !== 1 ? 's' : ''}
                {selectedSubcategory && ` in ${selectedSubcategory}`}
              </p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-2 gap-3"
              >
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onClick={() => goToProduct(product.id)}
                  />
                ))}
              </motion.div>
              {lastKey && !selectedSubcategory && (
                <div className="mt-4 text-center">
                  <button
                    onClick={() => loadProducts(true)}
                    disabled={isLoadingMore}
                    className="px-6 py-2.5 text-white rounded-xl text-sm font-medium disabled:opacity-50 flex items-center gap-2 mx-auto"
                    style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}
                  >
                    {isLoadingMore ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      'Load More Products'
                    )}
                  </button>
                </div>
              )}
            </>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
                <span className="text-4xl">📦</span>
              </div>
              <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">No products found</h3>
              <p className="text-[#6D8F89] text-sm max-w-xs">
                {selectedSubcategory
                  ? `No products in "${selectedSubcategory}" subcategory`
                  : `No products in this category`}
              </p>
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
