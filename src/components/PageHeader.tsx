import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightAction?: ReactNode;
  className?: string;
}

export function PageHeader({ title, subtitle, showBack, rightAction, className }: PageHeaderProps) {
  const navigate = useNavigate();

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('sticky top-0 z-40 v3-header safe-top shadow-lg', className)}
    >
      <div className="relative flex items-center justify-between h-12 px-4">
        <div className="flex items-center gap-2">
          {showBack && (
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 w-8 h-8" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <div>
            <h1 className="font-display font-bold text-base text-white leading-tight tracking-[-.01em]">{title}</h1>
            {subtitle && <p className="text-[11px] text-[#8FB6B0]">{subtitle}</p>}
          </div>
        </div>
        {rightAction}
      </div>
    </motion.header>
  );
}
