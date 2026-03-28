import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, ChevronRight, Check, Banknote, Truck, Calendar, Tag, X, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { AddressCard } from '@/components/AddressCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { StripeProvider } from '@/components/StripeProvider';
import { StripeCardForm } from '@/components/StripeCardForm';
import { addressesApi, ordersApi, paymentApi, shippingDatesApi, couponsApi, Address, CouponValidationResponse } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';

type CheckoutStep = 'address' | 'payment' | 'review';
type PaymentMethod = 'stripe' | 'cod';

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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [nextShippingDate, setNextShippingDate] = useState<string | null>(null);

  // Stripe state
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [isStripeProcessing, setIsStripeProcessing] = useState(false);
  const [isCreatingIntent, setIsCreatingIntent] = useState(false);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResponse | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) {
      setCouponError('Please enter a coupon code');
      return;
    }

    setIsValidatingCoupon(true);
    setCouponError(null);

    try {
      const result = await couponsApi.validate(couponCode.trim().toUpperCase(), total);
      if (result.valid) {
        setAppliedCoupon(result);
        toast.success(`Coupon applied! You save $${result.discount?.discountAmount.toFixed(2)}`);
        // Reset client secret so a new payment intent is created with updated amount
        setClientSecret(null);
        setPaymentIntentId(null);
      } else {
        setCouponError(result.error || 'Invalid coupon code');
        setAppliedCoupon(null);
      }
    } catch (error) {
      console.error('Coupon validation failed:', error);
      setCouponError('Failed to validate coupon');
      setAppliedCoupon(null);
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    // Reset client secret so a new payment intent is created with original amount
    setClientSecret(null);
    setPaymentIntentId(null);
  };

  // Create Stripe Payment Intent when user selects card payment
  const createPaymentIntent = async () => {
    if (clientSecret) return; // Already created

    setIsCreatingIntent(true);
    try {
      const discountAmount = appliedCoupon?.discount?.discountAmount || 0;
      const finalTotal = total - discountAmount;
      const result = await paymentApi.createIntent(finalTotal);
      setClientSecret(result.clientSecret);
      setPaymentIntentId(result.paymentIntentId);
    } catch (error) {
      console.error('Failed to create payment intent:', error);
      toast.error('Failed to initialize payment. Please try again.');
    } finally {
      setIsCreatingIntent(false);
    }
  };

  // Create payment intent when stripe is selected and moving to review
  useEffect(() => {
    if (paymentMethod === 'stripe' && step === 'payment' && !clientSecret) {
      createPaymentIntent();
    }
  }, [paymentMethod, step]);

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
    loadShippingDate();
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

  const loadShippingDate = async () => {
    try {
      const res = await shippingDatesApi.getAvailable();
      if (res.nextAvailable) {
        setNextShippingDate(res.nextAvailable);
      } else if (res.dates && res.dates.length > 0) {
        setNextShippingDate(res.dates[0].date);
      }
    } catch (error) {
      console.error('Failed to load shipping dates:', error);
    }
  };

  const formatShippingDate = (dateStr: string) => {
    try {
      const date = parseISO(dateStr);
      return format(date, 'EEEE, MMMM d, yyyy');
    } catch {
      return dateStr;
    }
  };

  const handleStripePaymentSuccess = async (stripePaymentIntentId: string) => {
    // Payment succeeded via Stripe Elements — now create the order
    try {
      const discountAmount = appliedCoupon?.discount?.discountAmount || 0;
      const finalTotal = total - discountAmount;

      const orderData = {
        items: items.map((item) => ({
          productId: item.productId,
          name: item.product?.name || '',
          price: item.product?.price || 0,
          imageUrl: item.product?.imageUrl || '',
          quantity: item.quantity,
          subtotal: item.subtotal || (item.product?.price || 0) * item.quantity,
        })),
        shippingAddress: {
          fullName: selectedAddress!.fullName,
          addressLine1: selectedAddress!.addressLine1,
          addressLine2: selectedAddress!.addressLine2,
          city: selectedAddress!.city,
          postalCode: selectedAddress!.postalCode,
          phone: selectedAddress!.phone,
        },
        paymentMethod: 'stripe',
        paymentIntentId: stripePaymentIntentId,
        totalAmount: finalTotal,
        subtotal: total,
        couponId: appliedCoupon?.coupon?.couponId,
        couponCode: appliedCoupon?.coupon?.code,
        discountAmount: discountAmount,
        notes: orderNotes,
        scheduledDeliveryDate: nextShippingDate,
      };

      const orderRes = await ordersApi.create(orderData);
      await clearCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${orderRes.order.orderId}`);
    } catch (error) {
      console.error('Order creation failed:', error);
      toast.error('Payment succeeded but order creation failed. Contact support.');
    } finally {
      setIsStripeProcessing(false);
    }
  };

  const handleStripePaymentError = (error: string) => {
    toast.error(error);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      toast.error('Please select a delivery address');
      return;
    }

    // For COD, place order directly
    if (paymentMethod === 'cod') {
      setIsPlacingOrder(true);
      try {
        const discountAmount = appliedCoupon?.discount?.discountAmount || 0;
        const finalTotal = total - discountAmount;

        const orderData = {
          items: items.map((item) => ({
            productId: item.productId,
            name: item.product?.name || '',
            price: item.product?.price || 0,
            imageUrl: item.product?.imageUrl || '',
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
          paymentMethod: 'cash_on_delivery',
          totalAmount: finalTotal,
          subtotal: total,
          couponId: appliedCoupon?.coupon?.couponId,
          couponCode: appliedCoupon?.coupon?.code,
          discountAmount: discountAmount,
          notes: orderNotes,
          scheduledDeliveryDate: nextShippingDate,
        };

        const orderRes = await ordersApi.create(orderData);
        await clearCart();
        toast.success('Order placed successfully!');
        navigate(`/orders/${orderRes.order.orderId}`);
      } catch (error) {
        console.error('Order failed:', error);
        toast.error('Failed to place order. Please try again.');
      } finally {
        setIsPlacingOrder(false);
      }
    }
    // For stripe, the StripeCardForm handles payment confirmation
  };

  const deliveryFee = 0;
  const grandTotal = total + deliveryFee;

  return (
    <div className="min-h-screen bg-background pb-72">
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

            <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
              {/* Cash on Delivery */}
              <div 
                className={`bg-card rounded-2xl p-4 shadow-card border-2 transition-all cursor-pointer ${
                  paymentMethod === 'cod' ? 'border-primary' : 'border-transparent'
                }`}
                onClick={() => setPaymentMethod('cod')}
              >
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="cod" id="cod" />
                  <div className="w-12 h-8 rounded bg-gradient-to-r from-green-600 to-green-400 flex items-center justify-center">
                    <Banknote className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="cod" className="font-medium cursor-pointer">Cash on Delivery</Label>
                    <p className="text-xs text-muted-foreground">Pay when you receive your order</p>
                  </div>
                  {paymentMethod === 'cod' && <Check className="w-5 h-5 text-primary" />}
                </div>
              </div>

              {/* Credit/Debit Card via Stripe */}
              <div 
                className={`bg-card rounded-2xl p-4 shadow-card border-2 transition-all cursor-pointer ${
                  paymentMethod === 'stripe' ? 'border-primary' : 'border-transparent'
                }`}
                onClick={() => setPaymentMethod('stripe')}
              >
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="stripe" id="stripe" />
                  <div className="w-12 h-8 rounded bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white">VISA</span>
                  </div>
                  <div className="flex-1">
                    <Label htmlFor="stripe" className="font-medium cursor-pointer">Credit/Debit Card</Label>
                    <p className="text-xs text-muted-foreground">Pay securely with Stripe</p>
                  </div>
                  {paymentMethod === 'stripe' && <Check className="w-5 h-5 text-primary" />}
                </div>
              </div>
            </RadioGroup>

            {/* Stripe Elements Card Form */}
            {paymentMethod === 'stripe' && (
              <>
                {isCreatingIntent ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary mr-2" />
                    <span className="text-muted-foreground">Initializing secure payment...</span>
                  </div>
                ) : clientSecret ? (
                  <StripeProvider clientSecret={clientSecret}>
                    <StripeCardForm
                      onPaymentSuccess={handleStripePaymentSuccess}
                      onPaymentError={handleStripePaymentError}
                      isProcessing={isStripeProcessing}
                      setIsProcessing={setIsStripeProcessing}
                    />
                  </StripeProvider>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    <p>Failed to initialize payment. Please try again.</p>
                    <Button variant="outline" className="mt-2" onClick={createPaymentIntent}>
                      Retry
                    </Button>
                  </div>
                )}
              </>
            )}

            {paymentMethod === 'cod' && (
              <>
                <p className="text-xs text-muted-foreground text-center">
                  Please have exact change ready for the delivery person.
                </p>
                <Button 
                  size="lg" 
                  className="w-full" 
                  onClick={() => setStep('review')}
                >
                  Review Order
                </Button>
              </>
            )}
          </motion.div>
        )}

        {step === 'review' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-semibold text-lg">Order Summary</h2>

            {/* Estimated Delivery */}
            {nextShippingDate && (
              <div className="bg-success/10 border border-success/20 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                    <Truck className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Estimated Delivery</p>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-success" />
                      <span className="font-semibold">{formatShippingDate(nextShippingDate)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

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

            {/* Payment Method */}
            <div className="bg-card rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">Payment Method</span>
                <button onClick={() => setStep('payment')} className="text-sm text-primary font-medium">
                  Change
                </button>
              </div>
              <div className="flex items-center gap-3">
                {paymentMethod === 'cod' ? (
                  <>
                    <Banknote className="w-5 h-5 text-success" />
                    <span className="font-medium">Cash on Delivery</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5 text-primary" />
                    <span className="font-medium">Credit/Debit Card (Stripe)</span>
                  </>
                )}
              </div>
            </div>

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

            {/* Coupon Code Section */}
            <div className="bg-card rounded-2xl p-4 shadow-card">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-5 h-5 text-primary" />
                <span className="font-medium">Coupon Code</span>
              </div>
              
              {appliedCoupon ? (
                <div className="flex items-center justify-between p-3 bg-success/10 border border-success/20 rounded-xl">
                  <div>
                    <p className="font-semibold text-success">{appliedCoupon.coupon?.code}</p>
                    <p className="text-xs text-muted-foreground">{appliedCoupon.coupon?.description}</p>
                    <p className="text-sm font-medium text-success">
                      -${appliedCoupon.discount?.discountAmount.toFixed(2)} off
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleRemoveCoupon}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter coupon code"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      onClick={handleApplyCoupon}
                      disabled={isValidatingCoupon || !couponCode.trim()}
                    >
                      {isValidatingCoupon ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Apply'
                      )}
                    </Button>
                  </div>
                  {couponError && (
                    <p className="text-xs text-destructive">{couponError}</p>
                  )}
                </div>
              )}
            </div>

            {/* Order Notes */}
            <div className="bg-card rounded-2xl p-4 shadow-card space-y-2">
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

      {/* Bottom Summary — only for COD on review step */}
      {step === 'review' && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-16 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border p-4 safe-bottom"
        >
          <div className="max-w-lg mx-auto space-y-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${total.toFixed(2)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-sm text-success">
                  <span>Discount ({appliedCoupon.coupon?.code})</span>
                  <span>-${appliedCoupon.discount?.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-success">Free</span>
              </div>
              <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
                <span>Total</span>
                <span>${(appliedCoupon?.discount?.finalTotal ?? grandTotal).toFixed(2)}</span>
              </div>
            </div>
            {paymentMethod === 'cod' && (
              <Button
                variant="cart"
                size="xl"
                className="w-full"
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder}
              >
                {isPlacingOrder ? 'Placing Order...' : `Place Order • $${(appliedCoupon?.discount?.finalTotal ?? grandTotal).toFixed(2)}`}
              </Button>
            )}
            {paymentMethod === 'stripe' && (
              <p className="text-xs text-center text-muted-foreground">
                Payment was completed securely via Stripe in the previous step.
              </p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
