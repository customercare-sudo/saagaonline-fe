import { useEffect, useMemo, useState } from 'react';
import { History, Loader2, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductCard } from '@/components/ProductCard';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { cartApi, ordersApi, productsApi, isInStock, Order, Product } from '@/lib/api';

const MAX_PRODUCTS = 12;

// Order lines come back either as cart-style rows ({ productId, product }) or as the
// flat shape sent at checkout ({ productId, name, price }); only the id and quantity matter.
const lineId = (l: any): string | undefined => l?.productId ?? l?.product?.id;
const lineQty = (l: any): number => Math.max(1, Number(l?.quantity) || 1);

export function OrderAgain() {
  const { isAuthenticated } = useAuth();
  const { refreshCart } = useCart();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setOrders(null);
      return;
    }
    let cancelled = false;
    Promise.all([ordersApi.getAll({ limit: 10 }), productsApi.getAllCached()])
      .then(([res, all]) => {
        if (cancelled) return;
        setOrders((res.orders || []).filter((o) => o.status !== 'cancelled'));
        setCatalog(all);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);

  // Most recently ordered first, each product once, using today's price/stock from the catalog.
  const recentProducts = useMemo(() => {
    if (!orders) return [];
    const sorted = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const seen = new Set<string>();
    const out: Product[] = [];
    for (const order of sorted) {
      for (const line of order.items || []) {
        const id = lineId(line);
        const product = id ? byId.get(id) : undefined;
        if (!id || !product || seen.has(id) || !isInStock(product)) continue;
        seen.add(id);
        out.push(product);
        if (out.length >= MAX_PRODUCTS) return out;
      }
    }
    return out;
  }, [orders, byId]);

  // Items of the latest order that are still available
  const lastOrderLines = useMemo(() => {
    if (!orders?.length) return [];
    const last = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
    return (last.items || [])
      .map((l) => ({ id: lineId(l), qty: lineQty(l) }))
      .filter((l): l is { id: string; qty: number } => {
        const p = l.id ? byId.get(l.id) : undefined;
        return !!p && isInStock(p);
      });
  }, [orders, byId]);

  const addLastOrder = async () => {
    if (!lastOrderLines.length || addingAll) return;
    setAddingAll(true);
    try {
      const results = await Promise.allSettled(lastOrderLines.map((l) => cartApi.add(l.id, l.qty)));
      const ok = results.filter((r) => r.status === 'fulfilled').length;
      await refreshCart();
      if (ok === 0) toast.error('Could not add your last order. Please try again.');
      else if (ok < results.length) toast.success(`Added ${ok} of ${results.length} items from your last order`);
      else toast.success(`Added ${ok} item${ok === 1 ? '' : 's'} from your last order`);
    } finally {
      setAddingAll(false);
    }
  };

  if (!isAuthenticated || recentProducts.length === 0) return null;

  return (
    <section style={{ marginTop: 22 }}>
      <div className="flex items-center justify-between gap-2" style={{ margin: '0 20px 12px' }}>
        <div className="flex items-center gap-2">
          <History className="w-5 h-5" style={{ color: 'var(--emerald)' }} />
          <h2 className="font-display font-bold text-[21px] tracking-[-.035em]" style={{ color: '#07302A' }}>
            Order again
          </h2>
        </div>
        {lastOrderLines.length > 0 && (
          <button
            onClick={addLastOrder}
            disabled={addingAll}
            className="inline-flex items-center gap-1.5 font-mono-v3 text-[10px] tracking-[.08em] uppercase font-semibold px-3 py-1.5 rounded-full text-white disabled:opacity-60"
            style={{ background: 'linear-gradient(120deg,#05473A,#0A3C63)' }}
          >
            {addingAll ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShoppingCart className="w-3 h-3" />}
            Add last order
          </button>
        )}
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2" style={{ padding: '0 20px' }}>
        {recentProducts.map((product) => (
          <div key={product.id} className="w-[160px] flex-shrink-0">
            <ProductCard product={product} onClick={() => navigate(`/product/${product.id}`)} />
          </div>
        ))}
      </div>
    </section>
  );
}
