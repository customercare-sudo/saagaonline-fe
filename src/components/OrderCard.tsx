import { motion } from 'framer-motion';
import { Package, Truck, CheckCircle, Clock, XCircle } from 'lucide-react';
import { Order } from '@/lib/api';
import { format } from 'date-fns';

interface OrderCardProps {
  order: Order;
  onClick?: () => void;
}

const statusConfig = {
  pending: { icon: Clock, color: '#B8860B', bg: 'rgba(184,134,11,.12)', label: 'Pending' },
  processing: { icon: Package, color: '#3EC8F5', bg: 'rgba(62,200,245,.12)', label: 'Processing' },
  shipped: { icon: Truck, color: '#2E7DF0', bg: 'rgba(46,125,240,.12)', label: 'Shipped' },
  delivered: { icon: CheckCircle, color: '#0FB981', bg: 'rgba(15,185,129,.12)', label: 'Delivered' },
  cancelled: { icon: XCircle, color: '#F0526B', bg: 'rgba(240,82,107,.12)', label: 'Cancelled' },
};

export function OrderCard({ order, onClick }: OrderCardProps) {
  const status = statusConfig[order.status] || statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="v3-card p-4 cursor-pointer hover:shadow-[0_18px_32px_-16px_rgba(7,48,42,.4)] transition-shadow duration-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-mono-v3 text-[#6D8F89]">Order #{order.orderId.slice(0, 8)}</p>
          <p className="text-xs text-[#6D8F89] mt-0.5">
            {format(new Date(order.createdAt), 'MMM d, yyyy • h:mm a')}
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: status.bg }}>
          <StatusIcon className="w-3.5 h-3.5" style={{ color: status.color }} />
          <span className="text-xs font-semibold" style={{ color: status.color }}>{status.label}</span>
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
                className="w-10 h-10 rounded-lg bg-[#F4F8F7] border-2 border-white overflow-hidden"
              >
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-4 h-4 text-[#6D8F89]" />
                  </div>
                )}
              </div>
            );
          })}
          {order.items.length > 3 && (
            <div className="w-10 h-10 rounded-lg bg-[#F4F8F7] flex items-center justify-center border-2 border-white">
              <span className="text-xs font-semibold text-[#6D8F89]">
                +{order.items.length - 3}
              </span>
            </div>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-[#07302A]">
            {order.items.length} item{order.items.length > 1 ? 's' : ''}
          </p>
        </div>
        <p className="font-mono-v3 font-bold text-lg text-[#07302A]">${order.totalAmount.toFixed(2)}</p>
      </div>
    </motion.div>
  );
}
