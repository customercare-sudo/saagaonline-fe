import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, ChevronRight, Check } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { AddressCard } from '@/components/AddressCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addressesApi, ordersApi, paymentApi, Address } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

type CheckoutStep = 'address' | 'payment' | 'review';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState<CheckoutStep>('address');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    if (items.length === 0) {
      navigate('/cart');
      return;
    }
    loadAddresses();
  }, [isAuthenticated, items]);

  const loadAddresses = async () => {
    try {
      const res = await addressesApi.getAll();
      setAddresses(res.addresses || []);
      const defaultAddr = res.addresses?.find((a) => a.isDefault);
      if (defaultAddr) {
        setSelectedAddress(defaultAddr);
      }
    } catch (error) {
      console.error('Failed to load addresses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }

    setIsPlacingOrder(true);
    try {
      // Create payment intent
      const paymentIntent = await paymentApi.createIntent(total);

      // Create order
      const orderData = {
        items: items.map((item) => ({
          productId: item.productId,
          name: item.product?.name || '',
          price: item.product?.price || 0,
          quantity: item.quantity,
          subtotal: item.subtotal || (item.product?.price || 0) * item.quantity,
        })),
        shippingAddress: {
          fullName: selectedAddress.fullName,
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2,
          city: selectedAddress.city,
          postalCode: selectedAddress.postalCode,
          phone: selectedAddress.phone,
        },
        paymentMethod: 'stripe',
        paymentIntentId: paymentIntent.paymentIntentId,
        totalAmount: total,
        notes: orderNotes,
      };

      const orderRes = await ordersApi.create(orderData);

      // Clear cart
      await clearCart();

      toast.success('Order placed successfully!');
      navigate(`/orders/${orderRes.order.orderId}`);
    } catch (error) {
      toast.error('Failed to place order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const deliveryFee = 0;
  const grandTotal = total + deliveryFee;

  return (
    <div className="min-h-screen bg-background pb-32">
      <PageHeader title="Checkout" showBack />

      {/* Progress Steps */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between">
          {(['address', 'payment', 'review'] as const).map((s, index) => (
            <div key={s} className="flex items-center">
              <button
                onClick={() => {
                  if (s === 'address' || (s === 'payment' && selectedAddress) || (s === 'review' && selectedAddress)) {
                    setStep(s);
                  }
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                  step === s
                    ? 'gradient-primary text-primary-foreground'
                    : (s === 'address' || (s === 'payment' && selectedAddress) || (s === 'review' && selectedAddress))
                    ? 'bg-primary/20 text-primary'
                    : 'bg-secondary text-muted-foreground'
                }`}
              >
                {(s === 'address' && selectedAddress && step !== 'address') ||
                (s === 'payment' && step === 'review') ? (
                  <Check className="w-4 h-4" />
                ) : (
                  index + 1
                )}
              </button>
              {index < 2 && (
                <div
                  className={`w-16 h-0.5 mx-2 ${
                    (index === 0 && selectedAddress) || (index === 1 && step === 'review')
                      ? 'bg-primary'
                      : 'bg-secondary'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>Address</span>
          <span>Payment</span>
          <span>Review</span>
        </div>
      </div>

      {/* Step Content */}
      <div className="px-4">
        {step === 'address' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Delivery Address
            </h2>

            {addresses.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">No saved addresses</p>
                <Button onClick={() => navigate('/addresses/new')}>Add Address</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {addresses.map((address) => (
                  <AddressCard
                    key={address.addressId}
                    address={address}
                    selectable
                    isSelected={selectedAddress?.addressId === address.addressId}
                    onSelect={() => setSelectedAddress(address)}
                  />
                ))}
                <Button variant="outline" className="w-full" onClick={() => navigate('/addresses/new')}>
                  Add New Address
                </Button>
              </div>
            )}

            {selectedAddress && (
              <Button size="lg" className="w-full" onClick={() => setStep('payment')}>
                Continue to Payment
              </Button>
            )}
          </motion.div>
        )}

        {step === 'payment' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              Payment Method
            </h2>

            <div className="bg-card rounded-2xl p-4 shadow-card border-2 border-primary">
              <div className="flex items-center gap-3">
                <div className="w-12 h-8 rounded bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-primary-foreground">VISA</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium">Credit/Debit Card</p>
                  <p className="text-xs text-muted-foreground">Pay securely with Stripe</p>
                </div>
                <Check className="w-5 h-5 text-primary" />
              </div>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Your payment will be processed securely through Stripe. We never store your card details.
            </p>

            <Button size="lg" className="w-full" onClick={() => setStep('review')}>
              Review Order
            </Button>
          </motion.div>
        )}

        {step === 'review' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-semibold text-lg">Order Summary</h2>

            {/* Delivery Address */}
            {selectedAddress && (
              <div className="bg-card rounded-2xl p-4 shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-muted-foreground">Delivering to</span>
                  <button onClick={() => setStep('address')} className="text-sm text-primary font-medium">
                    Change
                  </button>
                </div>
                <p className="font-medium">{selectedAddress.fullName}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedAddress.addressLine1}
                  {selectedAddress.addressLine2 && `, ${selectedAddress.addressLine2}`}
                </p>
                <p className="text-sm text-muted-foreground">{selectedAddress.city}, {selectedAddress.postalCode}</p>
              </div>
            )}

            {/* Items */}
            <div className="bg-card rounded-2xl p-4 shadow-card">
              <p className="text-sm font-medium text-muted-foreground mb-3">
                {items.length} item{items.length !== 1 ? 's' : ''}
              </p>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-secondary/50 overflow-hidden">
                      {item.product?.imageUrl && (
                        <img src={item.product.imageUrl} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.product?.name}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-medium">${item.subtotal?.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Delivery Notes (Optional)</Label>
              <Input
                id="notes"
                placeholder="Any special instructions for delivery..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom Summary */}
      {step === 'review' && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border p-4 safe-bottom"
        >
          <div className="max-w-lg mx-auto space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-success">Free</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
                <span>Total</span>
                <span>${grandTotal.toFixed(2)}</span>
              </div>
            </div>
            <Button
              variant="cart"
              size="xl"
              className="w-full"
              onClick={handlePlaceOrder}
              disabled={isPlacingOrder}
            >
              {isPlacingOrder ? 'Placing Order...' : `Place Order • $${grandTotal.toFixed(2)}`}
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
