import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Package, Truck, CheckCircle, Clock, XCircle, X } from 'lucide-react';
import { format } from 'date-fns';
import { ordersApi, Order } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNavigate } from 'react-router-dom';

interface Notification {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  message: string;
  createdAt: string;
  read: boolean;
}

const statusMessages: Record<string, string> = {
  pending: 'Your order has been placed and is awaiting confirmation.',
  processing: 'Your order is being prepared for shipment.',
  shipped: 'Your order is on its way!',
  delivered: 'Your order has been delivered successfully.',
  cancelled: 'Your order has been cancelled.',
};

const statusIcons: Record<string, typeof Package> = {
  pending: Clock,
  processing: Package,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
};

const statusColors: Record<string, string> = {
  pending: 'text-warning bg-warning/10',
  processing: 'text-info bg-info/10',
  shipped: 'text-primary bg-primary/10',
  delivered: 'text-success bg-success/10',
  cancelled: 'text-destructive bg-destructive/10',
};

export function NotificationSheet() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && isOpen) {
      loadNotifications();
    }
  }, [isAuthenticated, isOpen]);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await ordersApi.getAll({ limit: 20 });
      const orders = res.orders || [];
      
      // Transform orders into notifications
      const notifs: Notification[] = orders.map((order: Order) => ({
        id: order.orderId,
        orderId: order.orderId,
        orderNumber: order.orderId.slice(-8).toUpperCase(),
        status: order.status,
        message: statusMessages[order.status] || 'Order status updated.',
        createdAt: order.updatedAt || order.createdAt,
        read: false,
      }));
      
      setNotifications(notifs);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    setIsOpen(false);
    navigate(`/orders/${notification.orderId}`);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-white hover:bg-white/20">
          <Bell className="w-5 h-5" />
          {isAuthenticated && unreadCount > 0 && (
            <motion.span 
              className="absolute top-1.5 right-1.5 w-2 h-2 bg-white rounded-full"
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[340px] sm:w-[400px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notifications
          </SheetTitle>
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-100px)] mt-4">
          {!isAuthenticated ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">Sign in to view notifications</p>
              <Button className="mt-4" onClick={() => { setIsOpen(false); navigate('/auth'); }}>
                Sign In
              </Button>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-sm">No notifications yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {notifications.map((notification, index) => {
                  const StatusIcon = statusIcons[notification.status] || Package;
                  const colorClass = statusColors[notification.status] || statusColors.pending;
                  
                  return (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => handleNotificationClick(notification)}
                      className="p-3 bg-card rounded-xl border border-border cursor-pointer hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colorClass}`}>
                          <StatusIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">Order #{notification.orderNumber}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{notification.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(notification.createdAt), 'MMM d, h:mm a')}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
