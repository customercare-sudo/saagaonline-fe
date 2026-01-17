import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { SingaporePhoneInput } from '@/components/SingaporePhoneInput';
import { addressesApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function AddAddressPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: 'Singapore',
    postalCode: '',
    isDefault: false,
  });
  const [isPhoneValid, setIsPhoneValid] = useState(false);

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string, isValid: boolean) => {
    setFormData((prev) => ({ ...prev, phone: value }));
    setIsPhoneValid(isValid);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName || !formData.phone || !formData.addressLine1 || !formData.postalCode) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!isPhoneValid) {
      toast.error('Please enter a valid Singapore phone number');
      return;
    }

    setIsLoading(true);
    try {
      await addressesApi.create({
        fullName: formData.fullName,
        phone: formData.phone,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2 || undefined,
        city: formData.city,
        postalCode: formData.postalCode,
        isDefault: formData.isDefault,
      });
      toast.success('Address added successfully');
      navigate(-1);
    } catch (error) {
      toast.error('Failed to add address');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <PageHeader title="Add Address" showBack />

      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="px-4 mt-4 space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="fullName">Full Name *</Label>
          <Input
            id="fullName"
            placeholder="Full name"
            value={formData.fullName}
            onChange={(e) => handleChange('fullName', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number *</Label>
          <SingaporePhoneInput
            id="phone"
            value={formData.phone}
            onChange={handlePhoneChange}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="addressLine1">Address Line 1 *</Label>
          <Input
            id="addressLine1"
            placeholder="Street name and number"
            value={formData.addressLine1}
            onChange={(e) => handleChange('addressLine1', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="addressLine2">Address Line 2</Label>
          <Input
            id="addressLine2"
            placeholder="Unit number, building name (optional)"
            value={formData.addressLine2}
            onChange={(e) => handleChange('addressLine2', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              value={formData.city}
              onChange={(e) => handleChange('city', e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="postalCode">Postal Code *</Label>
            <Input
              id="postalCode"
              placeholder="123456"
              value={formData.postalCode}
              onChange={(e) => handleChange('postalCode', e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between py-4">
          <div>
            <p className="font-medium">Set as default address</p>
            <p className="text-sm text-muted-foreground">Use this address for all orders</p>
          </div>
          <Switch
            checked={formData.isDefault}
            onCheckedChange={(checked) => handleChange('isDefault', checked)}
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Address'}
        </Button>
      </motion.form>
    </div>
  );
}
