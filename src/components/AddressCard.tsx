import { motion } from 'framer-motion';
import { MapPin, Phone, Edit2, Trash2, Check } from 'lucide-react';
import { Address } from '@/lib/api';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

interface AddressCardProps {
  address: Address;
  isSelected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  selectable?: boolean;
}

export function AddressCard({
  address,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  selectable = false,
}: AddressCardProps) {
  return (
    <motion.div
      whileTap={selectable ? { scale: 0.98 } : undefined}
      onClick={selectable ? onSelect : undefined}
      className={cn(
        'relative bg-card rounded-2xl p-4 shadow-card transition-all duration-200',
        selectable && 'cursor-pointer hover:shadow-elevated',
        selectable && !isSelected && 'border-2 border-dashed border-border',
        isSelected && 'ring-2 ring-primary'
      )}
    >
      {address.isDefault && (
        <span className="absolute top-3 right-3 text-[10px] font-bold gradient-primary text-primary-foreground px-2 py-0.5 rounded-full">
          Default
        </span>
      )}

      {isSelected && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-3 right-3 w-6 h-6 rounded-full gradient-primary flex items-center justify-center"
        >
          <Check className="w-4 h-4 text-primary-foreground" />
        </motion.div>
      )}

      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <MapPin className="w-5 h-5 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold">{address.fullName}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {address.addressLine1}
            {address.addressLine2 && `, ${address.addressLine2}`}
          </p>
          <p className="text-sm text-muted-foreground">
            {address.city}, {address.postalCode}
          </p>
          <div className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground">
            <Phone className="w-3.5 h-3.5" />
            {address.phone}
          </div>
        </div>
      </div>

      {(onEdit || onDelete) && (
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
          {onEdit && (
            <Button variant="ghost" size="sm" onClick={onEdit} className="flex-1">
              <Edit2 className="w-4 h-4 mr-1.5" />
              Edit
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="flex-1 text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-4 h-4 mr-1.5" />
              Delete
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}
