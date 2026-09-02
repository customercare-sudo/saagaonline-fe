import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';

export function CartBar() {
  const { itemCount, total } = useCart();
  const navigate = useNavigate();
  const show = itemCount > 0;

  return (
    <div
      className="fixed left-4 right-4 z-40 flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-[20px] transition-all duration-300 max-w-lg mx-auto"
      style={{
        bottom: 'calc(70px + env(safe-area-inset-bottom))',
        background: 'linear-gradient(120deg,#06553F,#0A3C63)',
        color: '#EAFBF5',
        boxShadow: '0 20px 36px -18px rgba(6,39,74,.95)',
        transform: show ? 'translateY(0)' : 'translateY(24px)',
        opacity: show ? 1 : 0,
        pointerEvents: show ? 'auto' : 'none',
      }}
    >
      <div>
        <div className="font-mono-v3 text-[11px]" style={{ color: '#4FE3AE' }}>
          {itemCount} {itemCount === 1 ? 'ITEM' : 'ITEMS'}
        </div>
        <div className="text-sm font-bold mt-0.5">${total.toFixed(2)}</div>
      </div>
      <button
        onClick={() => navigate('/cart')}
        className="ml-auto border-none cursor-pointer font-bold text-[12.5px] px-4 py-2.5 rounded-[13px]"
        style={{ color: '#04241E', background: 'linear-gradient(120deg,#4FE3AE,#3EC8F5)' }}
      >
        View cart
      </button>
    </div>
  );
}
