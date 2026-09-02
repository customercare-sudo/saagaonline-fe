import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { addressesApi } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { PageLoader } from '@/components/LoadingSpinner';

export default function EditAddressPage() {
  const navigate = useNavigate();
  const { addressId } = useParams<{ addressId: string }>();
  const { isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: 'Singapore',
    postalCode: '',
    isDefault: false,
  });

  useEffect(() => {
    if (isAuthenticated && addressId) {
      loadAddress();
    } else if (!isAuthenticated) {
      navigate('/auth');
    }
  }, [isAuthenticated, addressId]);

  const loadAddress = async () => {
    try {
      const res = await addressesApi.getAll();
      const address = res.addresses?.find((a) => a.addressId === addressId);
      if (address) {
        setFormData({
          fullName: address.fullName || '',
          phone: address.phone || '',
          addressLine1: address.addressLine1 || '',
          addressLine2: address.addressLine2 || '',
          city: address.city || 'Singapore',
          postalCode: address.postalCode || '',
          isDefault: address.isDefault || false,
        });
      } else {
        toast.error('Address not found');
        navigate('/addresses');
      }
    } catch (error) {
      console.error('Failed to load address:', error);
      toast.error('Failed to load address');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: string, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fullName || !formData.phone || !formData.addressLine1 || !formData.postalCode) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (!addressId) return;

    setIsSaving(true);
    try {
      await addressesApi.update(addressId, {
        fullName: formData.fullName,
        phone: formData.phone,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2 || undefined,
        city: formData.city,
        postalCode: formData.postalCode,
        isDefault: formData.isDefault,
      });
      toast.success('Address updated successfully');
      navigate('/addresses');
    } catch (error) {
      toast.error('Failed to update address');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Edit Address" showBack />
        <PageLoader />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Edit Address" showBack />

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
          <Input
            id="phone"
            type="tel"
            placeholder="+65 8123 4567"
            value={formData.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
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
            <p className="font-medium text-[#07302A]">Set as default address</p>
            <p className="text-sm text-[#6D8F89]">Use this address for all orders</p>
          </div>
          <Switch
            checked={formData.isDefault}
            onCheckedChange={(checked) => handleChange('isDefault', checked)}
          />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Update Address'}
        </Button>
      </motion.form>
    </div>
  );
}
