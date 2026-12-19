import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, ChevronRight, Check, Truck, Calendar, Tag, X, Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { AddressCard } from '@/components/AddressCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StripeProvider } from '@/components/StripeProvider';
import { StripeCardForm } from '@/components/StripeCardForm';
import { PayNowQRDisplay } from '@/components/PayNowQRDisplay';
import { MIN_ORDER_AMOUNT } from '@/lib/constants';
import { requestConsent } from '@/lib/consent';
import { clearPendingPayNow, savePendingPayNow } from '@/lib/pendingPayNow';
import { addressesApi, ordersApi, paymentApi, shippingDatesApi, couponsApi, promotionsApi, ApiError, Address, CouponValidationResponse, ActivePromotionResponse, PromotionItem } from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { formatEtaRange } from '@/lib/utils';

type CheckoutStep = 'address' | 'payment' | 'review';
type PaymentMethod = 'stripe' | 'paynow';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, total, clearCart, isLoading: isCartLoading } = useCart();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState<CheckoutStep>('address');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('stripe');
  const [nextShippingDate, setNextShippingDate] = useState<string | null>(null);

  // Stripe / PayNow state
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | null>(null);
  const [isStripeProcessing, setIsStripeProcessing] = useState(false);
  const [isCreatingIntent, setIsCreatingIntent] = useState(false);
  const [payNowQrUrl, setPayNowQrUrl] = useState<string | null>(null);
  const [payNowHostedUrl, setPayNowHostedUrl] = useState<string | null>(null);

  // Coupon state
  const [couponCode, setCouponCode] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResponse | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Auto-apply promo state (e.g. "first 100 customers" launch offer)
  const [activePromotion, setActivePromotion] = useState<ActivePromotionResponse | null>(null);
  const [isAutoApplyingPromo, setIsAutoApplyingPromo] = useState(false);
  const [autoPromoDismissed, setAutoPromoDismissed] = useState(false);

  useEffect(() => {
    promotionsApi
      .getActive()
      .then(setActivePromotion)
      .catch(() => {
        // Non-critical: manual coupon entry still works if this fails
      });
  }, []);

  // Backend can return several concurrently-active promos (`promotions`), with
  // `promotion` as just one of them mirrored for back-compat — it does NOT
  // adjust based on cart total, so relying on it alone means any promo other
  // than the one it happens to mirror can never auto-apply. Pick for ourselves:
  // among promos the cart currently clears, auto-apply whichever gives the
  // biggest discount; if none qualify yet, surface the closest one to unlock
  // (lowest minimum spend) for the "add $X more" nudge below.
  const promotionCandidates: PromotionItem[] = (
    activePromotion?.promotions?.length ? activePromotion.promotions : activePromotion?.promotion ? [activePromotion.promotion] : []
  ).filter((p) => p.code && p.autoApply !== false && !p.soldOut);

  const promoRemainingOf = (p: PromotionItem) =>
    p.remaining ?? (p.usageLimit != null && p.usageCount != null ? Math.max(p.usageLimit - p.usageCount, 0) : null);
  const promoMinOf = (p: PromotionItem) => p.minPurchaseAmount ?? p.minOrderAmount ?? 0;
  const promoBenefitOf = (p: PromotionItem) => {
    if (p.discountType === 'percentage') {
      const pct = (total * (p.discountValue ?? 0)) / 100;
      return p.maxDiscountAmount != null ? Math.min(pct, p.maxDiscountAmount) : pct;
    }
    return p.maxDiscountAmount != null ? Math.min(p.discountValue ?? 0, p.maxDiscountAmount) : (p.discountValue ?? 0);
  };

  const eligiblePromotions = promotionCandidates.filter((p) => {
    const remaining = promoRemainingOf(p);
    return remaining === null || remaining > 0;
  });
  const qualifyingPromotions = eligiblePromotions.filter((p) => total >= promoMinOf(p));

  const promotion =
    qualifyingPromotions.length > 0
      ? qualifyingPromotions.reduce((best, p) => (promoBenefitOf(p) > promoBenefitOf(best) ? p : best))
      : eligiblePromotions.length > 0
        ? eligiblePromotions.reduce((closest, p) => (promoMinOf(p) < promoMinOf(closest) ? p : closest))
        : null;

  const promoMinAmount = promotion?.minPurchaseAmount ?? promotion?.minOrderAmount ?? null;
  const promoUsageLimit = promotion?.usageLimit ?? activePromotion?.usageLimit ?? null;
  const promoUsageCount = promotion?.usageCount ?? activePromotion?.usageCount ?? null;
  const promoRemaining =
    promotion?.remaining ??
    activePromotion?.remaining ??
    (promoUsageLimit != null && promoUsageCount != null ? Math.max(promoUsageLimit - promoUsageCount, 0) : null);

  // Auto-apply the launch promo once cart total clears its minimum, if eligible.
  // `/promotions/active` doesn't always echo an `autoApply` flag back — its whole
  // purpose (per the "first 100 customers" launch offer) is to be applied without
  // the customer typing a code, so only skip when the backend explicitly says false.
  useEffect(() => {
    if (activePromotion?.active === false || promotion?.autoApply === false || !promotion?.code) return;
    if (appliedCoupon || autoPromoDismissed || isValidatingCoupon) return;
    if (promoRemaining !== null && promoRemaining <= 0) return;
    if (promoMinAmount != null && total < promoMinAmount) return;

    let cancelled = false;
    setIsAutoApplyingPromo(true);
    couponsApi
      .validate(promotion.code, total)
      .then((result) => {
        if (cancelled) return;
        if (result.valid) {
          setAppliedCoupon(result);
          setClientSecret(null);
          setPaymentIntentId(null);
          toast.success(`🎉 Launch promo applied! You save $${result.discount?.discountAmount.toFixed(2)}`);
        }
      })
      .catch(() => {
        // Silent: this is a background convenience, manual entry still works
      })
      .finally(() => {
        if (!cancelled) setIsAutoApplyingPromo(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activePromotion, promotion, promoMinAmount, promoRemaining, total, appliedCoupon, autoPromoDismissed, isValidatingCoupon]);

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
    if (appliedCoupon?.coupon?.code && appliedCoupon.coupon.code === promotion?.code) {
      setAutoPromoDismissed(true);
    }
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    // Reset client secret so a new payment intent is created with original amount
    setClientSecret(null);
    setPaymentIntentId(null);
  };

  const createPaymentIntent = async () => {
    if (clientSecret) return;
    setIsCreatingIntent(true);
    try {
      const discountAmount = appliedCoupon?.discount?.discountAmount || 0;
      const finalTotal = total - discountAmount;
      const checkout = selectedAddress
        ? {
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
            notes: orderNotes,
            scheduledDeliveryDate: nextShippingDate,
            couponId: appliedCoupon?.coupon?.couponId,
            couponCode: appliedCoupon?.coupon?.code,
            discountAmount,
          }
        : undefined;
      const result = await paymentApi.createIntent(finalTotal, 'sgd', paymentMethod === 'paynow' ? 'paynow' : undefined, checkout);
      if (!result.clientSecret) throw new Error('No client secret returned from payment API');
      setClientSecret(result.clientSecret);
      setPaymentIntentId(result.paymentIntentId);
      if (paymentMethod === 'paynow') {
        setPayNowQrUrl(result.qrImageUrl || null);
        setPayNowHostedUrl(result.hostedInstructionsUrl || null);
        // The customer pays in their bank app, which can background/kill this page. Park the
        // order so PendingPayNowRecovery can still create it when they come back.
        if (checkout && result.paymentIntentId) {
          savePendingPayNow({
            paymentIntentId: result.paymentIntentId,
            createdAt: Date.now(),
            orderData: { ...checkout, paymentMethod: 'paynow', totalAmount: finalTotal, subtotal: total },
          });
        }
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'CONSENT_REQUIRED') {
        // Server has no (current) agreement on record: bring the consent screen back up
        toast.error('Please agree to the Terms of Service and Privacy Policy to place an order.');
        requestConsent();
        return;
      }
      if (error instanceof ApiError && error.code === 'MIN_ORDER_NOT_MET') {
        toast.error(error.message || `Minimum order is $${MIN_ORDER_AMOUNT}. Please add more items to your cart.`, { duration: 8000 });
        navigate('/cart');
        return;
      }
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Failed to create payment intent:', msg);
      toast.error(`Payment setup failed: ${msg}`);
    } finally {
      setIsCreatingIntent(false);
    }
  };

  useEffect(() => {
    if (step === 'review' && !clientSecret) {
      createPaymentIntent();
    }
  }, [step]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/auth');
      return;
    }
    if (!isCartLoading && items.length === 0) {
      navigate('/cart');
      return;
    }
    if (!isCartLoading && total < MIN_ORDER_AMOUNT) {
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
        paymentMethod: paymentMethod,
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
      clearPendingPayNow(stripePaymentIntentId);
      await clearCart();
      toast.success('Order placed successfully!');
      navigate(`/orders/${orderRes.order.orderId}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('Order creation failed:', msg);
      toast.error(`Payment succeeded but order creation failed (${msg}). Contact support.`, { duration: 10000 });
    } finally {
      setIsStripeProcessing(false);
    }
  };

  const handleStripePaymentError = (error: string) => {
    toast.error(error);
  };


  const deliveryFee = 0;
  const grandTotal = total + deliveryFee;

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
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
                    ? 'text-white'
                    : (s === 'address' || (s === 'payment' && selectedAddress) || (s === 'review' && selectedAddress))
                    ? 'text-[#0FB981]'
                    : 'bg-white text-[#6D8F89] border border-[rgba(7,48,42,.07)]'
                }`}
                style={
                  step === s
                    ? { background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }
                    : (s === 'address' || (s === 'payment' && selectedAddress) || (s === 'review' && selectedAddress))
                    ? { background: 'rgba(15,185,129,.12)' }
                    : undefined
                }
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
                  className="w-16 h-0.5 mx-2"
                  style={{
                    background:
                      (index === 0 && selectedAddress) || (index === 1 && step === 'review')
                        ? '#0FB981'
                        : 'rgba(7,48,42,.1)',
                  }}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-[#6D8F89]">
          <span>Address</span>
          <span>Payment</span>
          <span>Review</span>
        </div>
      </div>

      {/* Step Content */}
      <div className="px-4">
        {step === 'address' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <div>
              <h2 className="font-display font-semibold text-lg flex items-center gap-2 text-[#07302A]">
                <MapPin className="w-5 h-5 text-[#0FB981]" />
                Delivery Address
              </h2>
              {addresses.length > 0 && (
                <p className="text-sm text-[#6D8F89] mt-1 ml-7">
                  Tap an address to select it for delivery
                </p>
              )}
            </div>

            {addresses.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-[#6D8F89] mb-4">No saved addresses</p>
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

            {addresses.length > 0 && (
              <div className="space-y-2">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setStep('payment')}
                  disabled={!selectedAddress}
                >
                  Continue to Payment
                </Button>
                {!selectedAddress && (
                  <p className="text-xs text-center text-muted-foreground">
                    Select a delivery address above to continue
                  </p>
                )}
              </div>
            )}
          </motion.div>
        )}

        {step === 'payment' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-display font-semibold text-lg flex items-center gap-2 text-[#07302A]">
              <CreditCard className="w-5 h-5 text-[#0FB981]" />
              Payment Method
            </h2>

            {/* Credit/Debit Card */}
            <button
              onClick={() => setPaymentMethod('stripe')}
              className={`v3-card w-full p-4 border-2 text-left transition-all ${paymentMethod === 'stripe' ? '!border-[#0FB981]' : 'border-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-8 rounded bg-gradient-to-r from-blue-600 to-blue-400 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-white">VISA</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#07302A]">Credit / Debit Card</p>
                  <p className="text-xs text-[#6D8F89]">Visa, Mastercard, Amex</p>
                </div>
                {paymentMethod === 'stripe' && <Check className="w-5 h-5 text-[#0FB981]" />}
              </div>
            </button>

            {/* PayNow */}
            <button
              onClick={() => setPaymentMethod('paynow')}
              className={`v3-card w-full p-4 border-2 text-left transition-all ${paymentMethod === 'paynow' ? '!border-[#0FB981]' : 'border-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-8 rounded bg-red-600 flex items-center justify-center">
                  <span className="text-[9px] font-bold text-white leading-tight text-center">Pay<br/>Now</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[#07302A]">PayNow</p>
                  <p className="text-xs text-[#6D8F89]">Scan QR with your Singapore bank app</p>
                </div>
                {paymentMethod === 'paynow' && <Check className="w-5 h-5 text-[#0FB981]" />}
              </div>
            </button>

            <Button size="lg" className="w-full" onClick={() => setStep('review')}>
              Continue to Review
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </motion.div>
        )}

        {step === 'review' && (
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
            <h2 className="font-display font-semibold text-lg text-[#07302A]">Order Summary</h2>

            {/* Estimated Delivery */}
            {nextShippingDate && (
              <div className="rounded-2xl p-4" style={{ background: 'rgba(15,185,129,.08)', border: '1px solid rgba(15,185,129,.2)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(15,185,129,.15)' }}>
                    <Truck className="w-5 h-5 text-[#0FB981]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#6D8F89]">ETA</p>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#0FB981]" />
                      <span className="font-semibold text-[#07302A]">{formatEtaRange(nextShippingDate)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Delivery Address */}
            {selectedAddress && (
              <div className="v3-card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-[#6D8F89]">Delivering to</span>
                  <button onClick={() => setStep('address')} className="text-sm text-[#0FB981] font-medium">
                    Change
                  </button>
                </div>
                <p className="font-medium text-[#07302A]">{selectedAddress.fullName}</p>
                <p className="text-sm text-[#6D8F89]">
                  {selectedAddress.addressLine1}
                  {selectedAddress.addressLine2 && `, ${selectedAddress.addressLine2}`}
                </p>
                <p className="text-sm text-[#6D8F89]">{selectedAddress.city}, {selectedAddress.postalCode}</p>
              </div>
            )}

            {/* Payment Method */}
            <div className="v3-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#6D8F89]">Payment Method</span>
                <button onClick={() => setStep('payment')} className="text-sm text-[#0FB981] font-medium">
                  Change
                </button>
              </div>
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-[#0FB981]" />
                <span className="font-medium text-[#07302A]">{paymentMethod === 'paynow' ? 'PayNow' : 'Credit / Debit Card'}</span>
              </div>
            </div>

            {/* Items */}
            <div className="v3-card p-4">
              <p className="text-sm font-medium text-[#6D8F89] mb-3">
                {items.length} item{items.length !== 1 ? 's' : ''}
              </p>
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-[#F4F8F7] overflow-hidden">
                      {item.product?.imageUrl && (
                        <img src={item.product.imageUrl} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate text-[#07302A]">{item.product?.name}</p>
                      <p className="text-xs text-[#6D8F89]">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-mono-v3 font-medium text-[#07302A]">${item.subtotal?.toFixed(2)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Coupon Code Section */}
            <div className="v3-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Tag className="w-5 h-5 text-[#0FB981]" />
                <span className="font-medium text-[#07302A]">Coupon Code</span>
              </div>

              {appliedCoupon ? (
                <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(15,185,129,.08)', border: '1px solid rgba(15,185,129,.2)' }}>
                  <div>
                    {appliedCoupon.coupon?.code === promotion?.code && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-amber-600 bg-amber-500/15 px-1.5 py-0.5 rounded mb-1">
                        🎉 Launch Promo — Auto-applied
                      </span>
                    )}
                    <p className="font-semibold text-[#0FB981]">{appliedCoupon.coupon?.code}</p>
                    <p className="text-xs text-[#6D8F89]">{appliedCoupon.coupon?.description}</p>
                    <p className="text-sm font-medium text-[#0FB981]">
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
                  {isAutoApplyingPromo && (
                    <p className="text-xs text-[#6D8F89] flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin" /> Checking launch promo eligibility…
                    </p>
                  )}
                  {promotion?.autoApply !== false &&
                    promotion?.code &&
                    !autoPromoDismissed &&
                    promoMinAmount != null &&
                    total < promoMinAmount &&
                    (promoRemaining === null || promoRemaining > 0) && (
                      <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/10 to-fuchsia-500/10 border border-amber-500/30">
                        <div className="flex items-center justify-between text-[11px] font-medium mb-1.5 gap-2">
                          <span>
                            🎁 Add ${(promoMinAmount - total).toFixed(2)} more to auto-unlock
                            {promotion.discountValue ? ` $${promotion.discountValue.toFixed(0)}` : ''} OFF!
                          </span>
                          {promoRemaining !== null && (
                            <span className="text-amber-600 whitespace-nowrap">{promoRemaining} left</span>
                          )}
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-500 to-fuchsia-500 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min((total / promoMinAmount) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Order Notes */}
            <div className="v3-card p-4 space-y-2">
              <Label htmlFor="notes" className="text-[#07302A]">Delivery Notes (Optional)</Label>
              <Input
                id="notes"
                placeholder="Any special instructions for delivery..."
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
              />
            </div>

            <p className="text-xs text-center text-[#6D8F89] px-2">
              By placing this order you agree to our{' '}
              <Link to="/terms" className="text-[#0FB981] underline">Terms of Service</Link> and{' '}
              <Link to="/privacy" className="text-[#0FB981] underline">Privacy Policy</Link>.
            </p>

            {/* Payment section */}
            <div>
              {isCreatingIntent ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-[#0FB981] mr-2" />
                  <span className="text-[#6D8F89]">
                    {paymentMethod === 'paynow' ? 'Generating PayNow QR code...' : 'Initializing secure payment...'}
                  </span>
                </div>
              ) : paymentMethod === 'paynow' ? (
                payNowQrUrl ? (
                  <PayNowQRDisplay
                    qrImageUrl={payNowQrUrl}
                    hostedInstructionsUrl={payNowHostedUrl || undefined}
                    paymentIntentId={paymentIntentId!}
                    onSuccess={handleStripePaymentSuccess}
                    onError={handleStripePaymentError}
                    onExpired={() => {
                      setClientSecret(null);
                      setPayNowQrUrl(null);
                      toast.error('QR code expired. Please refresh to generate a new one.');
                    }}
                  />
                ) : (
                  <div className="text-center py-4 text-[#6D8F89]">
                    <p>Failed to generate PayNow QR. Please try again.</p>
                    <Button variant="outline" className="mt-2" onClick={() => { setClientSecret(null); createPaymentIntent(); }}>
                      Retry
                    </Button>
                  </div>
                )
              ) : clientSecret ? (
                <>
                  <h2 className="font-display font-semibold text-lg flex items-center gap-2 mb-3 text-[#07302A]">
                    <CreditCard className="w-5 h-5 text-[#0FB981]" />
                    Card Details
                  </h2>
                  <StripeProvider clientSecret={clientSecret}>
                    <StripeCardForm
                      onPaymentSuccess={handleStripePaymentSuccess}
                      onPaymentError={handleStripePaymentError}
                      isProcessing={isStripeProcessing}
                      setIsProcessing={setIsStripeProcessing}
                      amount={appliedCoupon?.discount?.finalTotal ?? grandTotal}
                      clientSecret={clientSecret}
                      pendingOrderData={selectedAddress ? {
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
                        paymentMethod: 'stripe',
                        totalAmount: total - (appliedCoupon?.discount?.discountAmount || 0),
                        subtotal: total,
                        couponId: appliedCoupon?.coupon?.couponId,
                        couponCode: appliedCoupon?.coupon?.code,
                        discountAmount: appliedCoupon?.discount?.discountAmount || 0,
                        notes: orderNotes,
                        scheduledDeliveryDate: nextShippingDate,
                      } : undefined}
                    />
                  </StripeProvider>
                </>
              ) : (
                <div className="text-center py-4 text-[#6D8F89]">
                  <p>Failed to initialize payment. Please try again.</p>
                  <Button variant="outline" className="mt-2" onClick={createPaymentIntent}>
                    Retry
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom price summary — review step */}
      {step === 'review' && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="v3-card mx-4 mt-2 p-4"
        >
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-[#6D8F89]">Subtotal</span>
              <span className="font-mono-v3 text-[#07302A]">${total.toFixed(2)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between text-sm text-[#0FB981]">
                <span>Discount ({appliedCoupon.coupon?.code})</span>
                <span className="font-mono-v3">-${appliedCoupon.discount?.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-[#6D8F89]">Delivery</span>
              <span className="text-[#0FB981]">Free</span>
            </div>
            <div className="flex justify-between font-bold text-lg pt-2 border-t border-[rgba(7,48,42,.07)] text-[#07302A]">
              <span className="font-display">Total</span>
              <span className="font-mono-v3">${(appliedCoupon?.discount?.finalTotal ?? grandTotal).toFixed(2)}</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
