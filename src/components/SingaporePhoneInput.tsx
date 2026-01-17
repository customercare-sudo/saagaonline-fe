import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface SingaporePhoneInputProps {
  value: string;
  onChange: (value: string, isValid: boolean) => void;
  placeholder?: string;
  className?: string;
  id?: string;
}

export function SingaporePhoneInput({
  value,
  onChange,
  placeholder = '8123 4567',
  className,
  id,
}: SingaporePhoneInputProps) {
  const [displayValue, setDisplayValue] = useState('');
  const [isValid, setIsValid] = useState(true);
  const [isTouched, setIsTouched] = useState(false);

  useEffect(() => {
    // Parse initial value if it has +65 prefix
    const cleanValue = value.replace(/^\+65\s?/, '').replace(/\s/g, '');
    setDisplayValue(formatPhoneNumber(cleanValue));
  }, []);

  const formatPhoneNumber = (digits: string) => {
    const clean = digits.replace(/\D/g, '').substring(0, 8);
    if (clean.length > 4) {
      return clean.substring(0, 4) + ' ' + clean.substring(4);
    }
    return clean;
  };

  const validateSingaporePhone = (digits: string) => {
    const clean = digits.replace(/\D/g, '');
    // Singapore phone numbers: 8 digits starting with 6, 8, or 9
    return clean.length === 8 && /^[689]/.test(clean);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value.replace(/\D/g, '').substring(0, 8);
    const formatted = formatPhoneNumber(input);
    setDisplayValue(formatted);
    
    const valid = validateSingaporePhone(input);
    setIsValid(valid || input.length === 0);
    
    // Store with +65 prefix
    const fullNumber = input.length > 0 ? `+65 ${formatted}` : '';
    onChange(fullNumber, valid);
  };

  const handleBlur = () => {
    setIsTouched(true);
    const clean = displayValue.replace(/\D/g, '');
    setIsValid(validateSingaporePhone(clean) || clean.length === 0);
  };

  return (
    <div className="relative">
      <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none">
        <span className="text-lg">🇸🇬</span>
        <span className="text-sm text-muted-foreground font-medium">+65</span>
      </div>
      <Input
        id={id}
        type="tel"
        placeholder={placeholder}
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        className={cn(
          'pl-[4.5rem]',
          isTouched && !isValid && displayValue.length > 0 && 'border-destructive focus-visible:ring-destructive',
          className
        )}
      />
      {isTouched && !isValid && displayValue.length > 0 && (
        <p className="text-xs text-destructive mt-1">
          Please enter a valid Singapore phone number (8 digits starting with 6, 8, or 9)
        </p>
      )}
    </div>
  );
}
