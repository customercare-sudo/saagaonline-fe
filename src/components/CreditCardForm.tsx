import { useState } from 'react';
import { motion } from 'framer-motion';
import { CreditCard, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface CreditCardFormProps {
  onCardChange: (card: CardDetails) => void;
  isValid: boolean;
}

export interface CardDetails {
  number: string;
  expiry: string;
  cvc: string;
  name: string;
}

export function CreditCardForm({ onCardChange, isValid }: CreditCardFormProps) {
  const [card, setCard] = useState<CardDetails>({
    number: '',
    expiry: '',
    cvc: '',
    name: '',
  });

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    return parts.length ? parts.join(' ') : v;
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.substring(0, 2) + '/' + v.substring(2, 4);
    }
    return v;
  };

  const handleChange = (field: keyof CardDetails, value: string) => {
    let formattedValue = value;
    
    if (field === 'number') {
      formattedValue = formatCardNumber(value);
      if (formattedValue.replace(/\s/g, '').length > 16) return;
    } else if (field === 'expiry') {
      formattedValue = formatExpiry(value.replace('/', ''));
      if (formattedValue.replace('/', '').length > 4) return;
    } else if (field === 'cvc') {
      formattedValue = value.replace(/[^0-9]/g, '').substring(0, 4);
    }

    const newCard = { ...card, [field]: formattedValue };
    setCard(newCard);
    onCardChange(newCard);
  };

  const getCardType = (number: string) => {
    const n = number.replace(/\s/g, '');
    if (n.startsWith('4')) return 'visa';
    if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return 'mastercard';
    if (n.startsWith('3')) return 'amex';
    return 'unknown';
  };

  const cardType = getCardType(card.number);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 mt-4"
    >
      {/* Card Preview */}
      <div className="relative h-48 rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 p-6 text-white shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-white/10 to-transparent rounded-full -translate-y-32 translate-x-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-primary/20 to-transparent rounded-full translate-y-24 -translate-x-24" />
        
        <div className="relative z-10 h-full flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div className="w-12 h-8 rounded bg-gradient-to-br from-yellow-400 to-yellow-600" />
            <div className="text-right">
              {cardType === 'visa' && <span className="text-2xl font-bold italic">VISA</span>}
              {cardType === 'mastercard' && (
                <div className="flex gap-1">
                  <div className="w-6 h-6 rounded-full bg-red-500 opacity-80" />
                  <div className="w-6 h-6 rounded-full bg-yellow-500 opacity-80 -ml-3" />
                </div>
              )}
              {cardType === 'amex' && <span className="text-lg font-bold">AMEX</span>}
              {cardType === 'unknown' && <CreditCard className="w-8 h-8 opacity-50" />}
            </div>
          </div>
          
          <div>
            <p className="text-lg tracking-[0.25em] font-mono">
              {card.number || '•••• •••• •••• ••••'}
            </p>
          </div>
          
          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-white/60 uppercase">Card Holder</p>
              <p className="font-medium tracking-wide">
                {card.name || 'YOUR NAME'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-white/60 uppercase">Expires</p>
              <p className="font-mono">{card.expiry || 'MM/YY'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Card Form */}
      <div className="space-y-4 bg-card rounded-2xl p-4 shadow-card mx-auto w-full">
        <div className="space-y-2">
          <Label htmlFor="cardNumber">Card Number</Label>
          <Input
            id="cardNumber"
            placeholder="1234 5678 9012 3456"
            value={card.number}
            onChange={(e) => handleChange('number', e.target.value)}
            className="font-mono w-full"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cardName">Cardholder Name</Label>
          <Input
            id="cardName"
            placeholder="John Doe"
            value={card.name}
            onChange={(e) => handleChange('name', e.target.value.toUpperCase())}
            className="uppercase"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="expiry">Expiry Date</Label>
            <Input
              id="expiry"
              placeholder="MM/YY"
              value={card.expiry}
              onChange={(e) => handleChange('expiry', e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cvc">CVC</Label>
            <Input
              id="cvc"
              placeholder="123"
              value={card.cvc}
              onChange={(e) => handleChange('cvc', e.target.value)}
              type="password"
              className="font-mono"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2">
          <Lock className="w-3 h-3" />
          <span>Your payment information is encrypted and secure</span>
        </div>
      </div>
    </motion.div>
  );
}

export function validateCard(card: CardDetails): boolean {
  const number = card.number.replace(/\s/g, '');
  const expiry = card.expiry.replace('/', '');
  
  return (
    number.length >= 15 &&
    number.length <= 16 &&
    card.name.length >= 2 &&
    expiry.length === 4 &&
    card.cvc.length >= 3
  );
}
