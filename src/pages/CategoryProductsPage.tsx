import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronRight, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { ProductCard } from '@/components/ProductCard';
import { ProductCardSkeleton } from '@/components/LoadingSpinner';
import { productsApi, Product } from '@/lib/api';
import { cn } from '@/lib/utils';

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
        const newProducts: Product[] = data.products || [];
        if (append) {
          setProducts(prev => {
            const existingIds = new Set(prev.map(p => p.id));
            return [...prev, ...newProducts.filter(p => !existingIds.has(p.id))];
          });
        } else {
          setProducts(newProducts);
        }
        setLastKey(data.lastKey || null);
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

  // Reload products when category or subcategory changes
  useEffect(() => {
    if (category) {
      setLastKey(null);
      loadProducts();
    }
  }, [category, selectedSubcategory, loadProducts]);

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
                    onClick={() => navigate(`/product/${product.id}`)}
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
