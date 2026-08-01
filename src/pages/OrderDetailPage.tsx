import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, MapPin, CreditCard, Calendar, ArrowLeft, XCircle, Tag } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ordersApi, Order } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30',
  confirmed: 'bg-blue-500/20 text-blue-700 border-blue-500/30',
  processing: 'bg-purple-500/20 text-purple-700 border-purple-500/30',
  shipped: 'bg-teal-500/20 text-teal-700 border-teal-500/30',
  delivered: 'bg-green-500/20 text-green-700 border-green-500/30',
  cancelled: 'bg-red-500/20 text-red-700 border-red-500/30',
};

export default function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);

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

  const handleCancelOrder = async () => {
    if (!orderId) return;
    setIsCancelling(true);
    try {
      await ordersApi.cancel(orderId);
      toast.success('Order cancelled successfully');
      loadOrder(); // Reload to get updated status
    } catch (error) {
      console.error('Failed to cancel order:', error);
      toast.error('Failed to cancel order. Please try again.');
    } finally {
      setIsCancelling(false);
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
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Order Details" showBack />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Package className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">Sign in to view order</h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-6">
            Please sign in to view your order details.
          </p>
          <Button onClick={() => navigate('/auth')}>Sign In</Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Order Details" showBack />
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="Order Details" showBack />
        <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
          <Package className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="font-semibold text-lg mb-2">Order not found</h3>
          <p className="text-muted-foreground text-sm max-w-xs mb-6">
            We couldn't find this order. It may have been removed or the link is incorrect.
          </p>
          <Button onClick={() => navigate('/orders')}>View All Orders</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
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
          className="bg-card rounded-xl p-4 border border-border"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Order Status</h3>
            <Badge className={statusColors[order.status] || statusColors.pending}>
              {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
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
            className="bg-card rounded-xl p-4 border border-border"
          >
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-5 h-5 text-primary" />
              <h3 className="font-semibold">Delivery Address</h3>
            </div>
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">{order.shippingAddress.fullName}</p>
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
          className="bg-card rounded-xl p-4 border border-border"
        >
          <h3 className="font-semibold mb-3">Items ({order.items?.length || 0})</h3>
          <div className="space-y-3">
            {order.items?.map((item: any, index) => {
              // Handle both API structures: item.product.* or item.* directly
              const imageUrl = item.product?.imageUrl || item.imageUrl;
              const name = item.product?.name || item.name || 'Product';
              const price = item.product?.price || item.price || 0;
              const subtotal = item.subtotal || price * item.quantity;
              
              return (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg bg-secondary overflow-hidden flex-shrink-0">
                    {imageUrl ? (
                      <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{name}</p>
                    <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p className="font-semibold text-sm">${subtotal.toFixed(2)}</p>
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
          className="bg-card rounded-xl p-4 border border-border"
        >
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="w-5 h-5 text-primary" />
            <h3 className="font-semibold">Payment Summary</h3>
          </div>
          <div className="space-y-2 text-sm">
            {(order as any).subtotal && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${(order as any).subtotal?.toFixed(2)}</span>
              </div>
            )}
            {(order as any).discountAmount && (order as any).discountAmount > 0 && (
              <div className="flex justify-between text-success">
                <span className="flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  Discount {(order as any).couponCode && `(${(order as any).couponCode})`}
                </span>
                <span>-${(order as any).discountAmount?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivery</span>
              <span className="text-success">Free</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border font-semibold">
              <span>Total</span>
              <span>${order.totalAmount?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground pt-1">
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
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="destructive" 
                  className="w-full"
                  disabled={isCancelling}
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  {isCancelling ? 'Cancelling...' : 'Cancel Order'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel Order</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to cancel this order? This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep Order</AlertDialogCancel>
                  <AlertDialogAction onClick={handleCancelOrder} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                    Yes, Cancel Order
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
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
