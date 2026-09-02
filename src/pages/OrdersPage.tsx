import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Package, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { OrderCard } from '@/components/OrderCard';
import { PageLoader } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { ordersApi, Order } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

type OrderStatus = 'all' | 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

const statusTabs: { value: OrderStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
];

export default function OrdersPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<OrderStatus>('all');

  useEffect(() => {
    if (isAuthenticated) {
      loadOrders();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const loadOrders = async () => {
    setIsLoading(true);
    try {
      const res = await ordersApi.getAll({ limit: 50 });
      setOrders(res.orders || []);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredOrders = activeTab === 'all'
    ? orders
    : orders.filter((order) => order.status === activeTab);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Orders" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center px-4 py-20 text-center"
        >
          <div className="w-24 h-24 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
            <Package className="w-10 h-10 text-[#0FB981]" />
          </div>
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Sign in to view orders</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Track your orders and view your purchase history.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </motion.div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Orders" />
        <PageLoader />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Orders" subtitle={`${orders.length} order${orders.length !== 1 ? 's' : ''}`} />

      {/* Status Tabs */}
      <div className="sticky top-16 z-30 backdrop-blur-xl px-4 pb-4" style={{ background: 'rgba(244,248,247,.95)' }}>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {statusTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === tab.value
                  ? 'text-white'
                  : 'bg-white text-[#6D8F89] border border-[rgba(7,48,42,.07)] hover:bg-[#F4F8F7]'
              }`}
              style={activeTab === tab.value ? { background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' } : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      <div className="px-4 space-y-3">
        {filteredOrders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
              <Package className="w-8 h-8 text-[#0FB981]" />
            </div>
            <h3 className="font-display font-semibold mb-2 text-[#07302A]">No orders found</h3>
            <p className="text-[#6D8F89] text-sm">
              {activeTab === 'all'
                ? "You haven't placed any orders yet."
                : `No ${activeTab} orders found.`}
            </p>
          </motion.div>
        ) : (
          filteredOrders.map((order, index) => (
            <motion.div
              key={order.orderId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <OrderCard order={order} onClick={() => navigate(`/orders/${order.orderId}`)} />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
