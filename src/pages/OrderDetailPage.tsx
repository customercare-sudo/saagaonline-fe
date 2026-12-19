import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, MapPin, CreditCard, Calendar, ArrowLeft, MessageCircle, Tag } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ordersApi, Order } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { format, parseISO } from 'date-fns';

const statusColors: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-700 border-amber-500/25',
  confirmed: 'bg-[#3EC8F5]/15 text-[#1B7FA8] border-[#3EC8F5]/25',
  processing: 'bg-[#3EC8F5]/15 text-[#1B7FA8] border-[#3EC8F5]/25',
  shipped: 'bg-[#2E7DF0]/15 text-[#2E7DF0] border-[#2E7DF0]/25',
  delivered: 'bg-[#0FB981]/15 text-[#0FB981] border-[#0FB981]/25',
  cancelled: 'bg-[#F0526B]/15 text-[#F0526B] border-[#F0526B]/25',
};

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated && orderId) {
      loadOrder();
    }
  }, [isAuthenticated, orderId]);

  const loadOrder = async () => {
    if (!orderId) return;
    setIsLoading(true);
    try {
      const res = await ordersApi.getById(orderId);
      setOrder(res);
    } catch (error) {
      console.error('Failed to load order:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d, yyyy • h:mm a');
    } catch {
      return dateStr;
    }
  };

  const canCancelOrder = order?.status === 'pending';

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Order Details" showBack />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Package className="w-16 h-16 text-[#0FB981] mb-4" />
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Sign in to view order</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            Please sign in to view your order details.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Order Details" showBack />
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Order Details" showBack />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Package className="w-16 h-16 text-[#0FB981] mb-4" />
          <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">Order not found</h3>
          <p className="text-[#6D8F89] text-sm max-w-xs mb-6">
            We couldn't find this order. It may have been removed or the link is incorrect.
          </p>
          <Button onClick={() => navigate('/orders')}>View All Orders</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader
        title={`Order #${order.orderId.slice(-8).toUpperCase()}`}
        subtitle={formatDate(order.createdAt)}
        showBack
      />

      <div className="px-4 mt-4 space-y-4">
        {/* Order Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="v3-card p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[#07302A]">Order Status</h3>
            <Badge className={statusColors[order.status] || statusColors.pending}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#6D8F89]">
            <Calendar className="w-4 h-4" />
            <span>Placed on {formatDate(order.createdAt)}</span>
          </div>
        </motion.div>

        {/* Delivery Address */}
        {order.shippingAddress && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="v3-card p-4"
          >
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5 text-[#0FB981]" />
              <h3 className="font-display font-semibold text-[#07302A]">Delivery Address</h3>
            </div>
            <div className="text-sm text-[#6D8F89]">
              <p className="font-medium text-[#07302A]">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.addressLine1}</p>
              {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
              <p>{order.shippingAddress.city} {order.shippingAddress.postalCode}</p>
              {order.shippingAddress.phone && <p className="mt-1">{order.shippingAddress.phone}</p>}
            </div>
          </motion.div>
        )}

        {/* Order Items */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="v3-card p-4"
        >
          <h3 className="font-display font-semibold mb-3 text-[#07302A]">Items ({order.items?.length || 0})</h3>
          <div className="space-y-3">
            {order.items?.map((item: any, index) => {
              // Handle both API structures: item.product.* or item.* directly
              const imageUrl = item.product?.imageUrl || item.imageUrl;
              const name = item.product?.name || item.name || 'Product';
              const price = item.product?.price || item.price || 0;
              const subtotal = item.subtotal || price * item.quantity;
              const weight = item.product?.weight || item.weight;
              const unit = item.product?.unit || item.unit;

              return (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg bg-[#F4F8F7] overflow-hidden flex-shrink-0">
                    {imageUrl ? (
                      <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-6 h-6 text-[#6D8F89]" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate text-[#07302A]">{name}</p>
                    <p className="text-xs text-[#6D8F89]">
                      {weight && unit && `${weight}${unit} · `}Qty: {item.quantity}
                    </p>
                  </div>
                  <p className="font-mono-v3 font-semibold text-sm text-[#07302A]">${subtotal.toFixed(2)}</p>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Payment Summary */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="v3-card p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="w-5 h-5 text-[#0FB981]" />
            <h3 className="font-display font-semibold text-[#07302A]">Payment Summary</h3>
          </div>
          <div className="space-y-2 text-sm">
            {(order as any).subtotal && (
              <div className="flex justify-between">
                <span className="text-[#6D8F89]">Subtotal</span>
                <span className="font-mono-v3 text-[#07302A]">${(order as any).subtotal?.toFixed(2)}</span>
              </div>
            )}
            {(order as any).discountAmount && (order as any).discountAmount > 0 && (
              <div className="flex justify-between text-[#0FB981]">
                <span className="flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  Discount {(order as any).couponCode && `(${(order as any).couponCode})`}
                </span>
                <span className="font-mono-v3">-${(order as any).discountAmount?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#6D8F89]">Delivery</span>
              <span className="text-[#0FB981]">Free</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[rgba(7,48,42,.07)] font-semibold text-[#07302A]">
              <span className="font-display">Total</span>
              <span className="font-mono-v3">${order.totalAmount?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#6D8F89] pt-1">
              <span>Payment Method</span>
              <span>{order.paymentMethod || 'Credit/Debit Card'}</span>
            </div>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="space-y-3 pt-2"
        >
          {canCancelOrder && (
            <a href="https://wa.me/6589672918" target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="outline" className="w-full">
                <MessageCircle className="w-4 h-4 mr-2" />
                WhatsApp Us to Cancel
              </Button>
            </a>
          )}
          
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => navigate('/orders')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              All Orders
            </Button>
            <Button className="flex-1" onClick={() => navigate('/support')}>
              Need Help?
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
