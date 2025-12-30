import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { AddressCard } from '@/components/AddressCard';
import { PageLoader } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { addressesApi, Address } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export default function AddressesPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      loadAddresses();
    } else {
      setIsLoading(false);
      navigate('/auth');
    }
  }, [isAuthenticated]);

  const loadAddresses = async () => {
    setIsLoading(true);
    try {
      const res = await addressesApi.getAll();
      setAddresses(res.addresses || []);
    } catch (error) {
      console.error('Failed to load addresses:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (addressId: string) => {
    try {
      await addressesApi.delete(addressId);
      toast.success('Address deleted');
      loadAddresses();
    } catch (error) {
      toast.error('Failed to delete address');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <PageHeader title="My Addresses" showBack />
        <PageLoader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <PageHeader
        title="My Addresses"
        showBack
        rightAction={
          <Button size="icon" onClick={() => navigate('/addresses/new')}>
            <Plus className="w-5 h-5" />
          </Button>
        }
      />

      <div className="px-4 mt-4 space-y-3">
        {addresses.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-4">
              <MapPin className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">No addresses saved</h3>
            <p className="text-muted-foreground text-sm mb-4">Add an address for faster checkout</p>
            <Button onClick={() => navigate('/addresses/new')}>
              <Plus className="w-4 h-4 mr-2" />
              Add Address
            </Button>
          </motion.div>
        ) : (
          addresses.map((address, index) => (
            <motion.div
              key={address.addressId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <AddressCard
                address={address}
                onEdit={() => navigate(`/addresses/${address.addressId}/edit`)}
                onDelete={() => handleDelete(address.addressId)}
              />
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
