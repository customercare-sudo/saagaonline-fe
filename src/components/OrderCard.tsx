import { motion } from 'framer-motion';
import { Package, Truck, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Order } from '@/lib/api';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface OrderCardProps {
  order: Order;
  onClick?: () => void;
}

const statusConfig = {
  pending: { icon: Clock, color: 'text-warning', bg: 'bg-warning/10', label: 'Pending' },
  processing: { icon: Package, color: 'text-info', bg: 'bg-info/10', label: 'Processing' },
  shipped: { icon: Truck, color: 'text-primary', bg: 'bg-primary/10', label: 'Shipped' },
  delivered: { icon: CheckCircle, color: 'text-success', bg: 'bg-success/10', label: 'Delivered' },
  cancelled: { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Cancelled' },
};

export function OrderCard({ order, onClick }: OrderCardProps) {
  const status = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="bg-card rounded-2xl p-4 shadow-card cursor-pointer hover:shadow-elevated transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-muted-foreground">Order #{order.orderId.slice(0, 8)}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {format(new Date(order.createdAt), 'MMM d, yyyy • h:mm a')}
          </p>
        </div>
        <div className={cn('flex items-center gap-1.5 px-2.5 py-1 rounded-full', status.bg)}>
          <StatusIcon className={cn('w-3.5 h-3.5', status.color)} />
          <span className={cn('text-xs font-semibold', status.color)}>{status.label}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className="flex -space-x-2">
          {order.items.slice(0, 3).map((item: any, index) => {
            // Handle both API structures: item.product?.imageUrl or item.imageUrl directly
            const imageUrl = item.product?.imageUrl || item.imageUrl;
            return (
              <div
                key={index}
                className="w-10 h-10 rounded-lg bg-secondary/50 border-2 border-card overflow-hidden"
              >
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-4 h-4 text-muted-foreground" />
                  </div>
                )}
              </div>
            );
          })}
          {order.items.length > 3 && (
            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center border-2 border-card">
              <span className="text-xs font-semibold text-muted-foreground">
                +{order.items.length - 3}
              </span>
            </div>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium">
            {order.items.length} item{order.items.length > 1 ? 's' : ''}
          </p>
        </div>
        <p className="font-bold text-lg">${order.totalAmount.toFixed(2)}</p>
      </div>

      {order.estimatedDelivery && order.status !== 'delivered' && order.status !== 'cancelled' && (
        <div className="pt-3 border-t border-border">
          <p className="text-xs text-muted-foreground">
            Estimated delivery:{' '}
            <span className="font-semibold text-foreground">
              {format(new Date(order.estimatedDelivery), 'MMM d, yyyy')}
            </span>
          </p>
        </div>
      )}
    </motion.div>
  );
}
