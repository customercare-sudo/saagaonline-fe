import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface PaymentMethod {
  id: string;
  type: 'card';
  last4: string;
  brand: string;
  expiryMonth: number;
  expiryYear: number;
  isDefault: boolean;
}

export default function PaymentMethodsPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [cvv, setCvv] = useState('');

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!cardNumber || cardNumber.length < 16) {
      toast.error('Please enter a valid card number');
      return;
    }
    if (!expiryDate || expiryDate.length < 5) {
      toast.error('Please enter a valid expiry date');
      return;
    }
    if (!cvv || cvv.length < 3) {
      toast.error('Please enter a valid CVV');
      return;
    }

    // In production, this would integrate with Stripe or another payment processor
    const newCard: PaymentMethod = {
      id: Date.now().toString(),
      type: 'card',
      last4: cardNumber.slice(-4),
      brand: 'Visa',
      expiryMonth: parseInt(expiryDate.split('/')[0]) || 12,
      expiryYear: 2000 + (parseInt(expiryDate.split('/')[1]) || 25),
      isDefault: paymentMethods.length === 0,
    };
    setPaymentMethods([...paymentMethods, newCard]);
    setIsDialogOpen(false);
    setCardNumber('');
    setExpiryDate('');
    setCvv('');
    toast.success('Payment method added');
  };

  const handleRemove = (id: string) => {
    setPaymentMethods(paymentMethods.filter((pm) => pm.id !== id));
    toast.success('Payment method removed');
  };

  const handleSetDefault = (id: string) => {
    setPaymentMethods(
      paymentMethods.map((pm) => ({
        ...pm,
        isDefault: pm.id === id,
      }))
    );
    toast.success('Default payment method updated');
  };

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Payment Methods" showBack />

      <div className="p-4 space-y-4">
        {paymentMethods.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(15,185,129,.1)' }}>
              <CreditCard className="w-8 h-8 text-[#0FB981]" />
            </div>
            <h3 className="font-display font-semibold text-lg mb-2 text-[#07302A]">No payment methods</h3>
            <p className="text-[#6D8F89] text-sm mb-6">
              Add a payment method to make checkout faster
            </p>
          </motion.div>
        ) : (
          paymentMethods.map((pm, index) => (
            <motion.div
              key={pm.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="v3-card p-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <CreditCard className="w-6 h-6 text-[#0FB981]" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-[#07302A]">
                    {pm.brand} •••• {pm.last4}
                  </p>
                  <p className="text-sm text-[#6D8F89]">
                    Expires {pm.expiryMonth}/{pm.expiryYear}
                  </p>
                </div>
                {pm.isDefault && (
                  <span className="text-xs px-2 py-1 rounded-full" style={{ background: 'rgba(15,185,129,.1)', color: '#0FB981' }}>
                    Default
                  </span>
                )}
              </div>
              <div className="flex gap-2 mt-4">
                {!pm.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSetDefault(pm.id)}
                  >
                    Set as Default
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => handleRemove(pm.id)}
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Remove
                </Button>
              </div>
            </motion.div>
          ))
        )}

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full" size="lg">
              <Plus className="w-5 h-5 mr-2" />
              Add Payment Method
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddCard} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="cardNumber">Card Number</Label>
                <Input
                  id="cardNumber"
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                  maxLength={16}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiry">Expiry Date</Label>
                  <Input
                    id="expiry"
                    placeholder="MM/YY"
                    value={expiryDate}
                    onChange={(e) => {
                      let value = e.target.value.replace(/\D/g, '');
                      if (value.length >= 2) {
                        value = value.slice(0, 2) + '/' + value.slice(2, 4);
                      }
                      setExpiryDate(value);
                    }}
                    maxLength={5}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV</Label>
                  <Input
                    id="cvv"
                    type="password"
                    placeholder="123"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full">
                Add Card
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
