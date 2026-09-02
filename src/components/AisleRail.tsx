import { Category } from '@/lib/api';

interface AisleRailProps {
  categories: Category[];
  onSelectCategory: (categoryName: string) => void;
  onSelectAll: () => void;
}

const GLYPHS: { match: RegExp; icon: JSX.Element }[] = [
  {
    match: /atta|dhall|dal|rice|grain/i,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <path d="M12 3c1.6 2.6 1.6 5 0 7.5C10.4 8 10.4 5.6 12 3Z" fill="#E0A928" />
        <path d="M5 16.5c4.5-1.6 9.5-1.6 14 0-4.5 2-9.5 2-14 0Z" fill="#9C6E15" />
      </svg>
    ),
  },
  {
    match: /bakery|biscuit|juice|bread/i,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <path d="M4 13c0-3.3 3.6-6 8-6s8 2.7 8 6v3H4v-3Z" fill="#D89A5C" />
        <circle cx="9.5" cy="12" r="1.1" fill="#5A3617" />
        <circle cx="14" cy="13" r="1.1" fill="#5A3617" />
      </svg>
    ),
  },
  {
    match: /bath|body|clean|repel/i,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <rect x="7" y="8" width="10" height="13" rx="3" fill="#2E7DF0" />
        <rect x="10" y="3.5" width="4" height="4.5" rx="1.3" fill="#0A3C63" />
      </svg>
    ),
  },
  {
    match: /masala|spice|chip|chocolate|snack|instant/i,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <path d="M6 9h12l-1.2 11H7.2L6 9Z" fill="#E2703A" />
        <path d="M9 9V6.5a3 3 0 0 1 6 0V9" stroke="#B4471E" strokeWidth={1.8} />
      </svg>
    ),
  },
  {
    match: /oil|ghee|milk|cereal|nut/i,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <path d="M8 8h8v12H8z" fill="#F0C24B" />
        <path d="M10 8V4h4v4" stroke="#B4901F" strokeWidth={1.8} />
      </svg>
    ),
  },
];

const DEFAULT_GLYPH = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <path d="M6 8h12l-1.4 11.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6 8Z" stroke="#0B6E52" strokeWidth={2} strokeLinejoin="round" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="#0B6E52" strokeWidth={2} />
  </svg>
);

const EVERYTHING_GLYPH = (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
    <rect x="3.5" y="7.5" width="17" height="12" rx="2" stroke="#0B6E52" strokeWidth={2} />
    <path d="M3.5 11.5h17M9 7.5V4.5h6v3" stroke="#0B6E52" strokeWidth={2} />
  </svg>
);

function glyphFor(name: string) {
  const hit = GLYPHS.find((g) => g.match.test(name));
  return hit ? hit.icon : DEFAULT_GLYPH;
}

export function AisleRail({ categories, onSelectCategory, onSelectAll }: AisleRailProps) {
  return (
    <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-5 pb-1.5">
      <button
        onClick={onSelectAll}
        className="flex-none flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border transition-transform"
        style={{
          background: 'linear-gradient(120deg,#05473A,#0A3C63)',
          borderColor: 'transparent',
          boxShadow: '0 12px 22px -12px rgba(6,39,74,.9)',
        }}
      >
        <span className="w-7 h-7 rounded-[9px] grid place-items-center flex-none" style={{ background: 'rgba(255,255,255,.92)' }}>
          {EVERYTHING_GLYPH}
        </span>
        <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: '#EAFBF5' }}>
          Everything
        </span>
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => onSelectCategory(cat.name)}
          className="flex-none flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full border transition-transform hover:-translate-y-0.5"
          style={{
            background: '#fff',
            borderColor: 'rgba(7,48,42,.07)',
            boxShadow: '0 2px 6px -3px rgba(7,48,42,.25)',
          }}
        >
          <span className="w-7 h-7 rounded-[9px] grid place-items-center flex-none" style={{ background: '#EFF6F4' }}>
            {glyphFor(cat.name)}
          </span>
          <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: '#33605A' }}>
            {cat.name}
          </span>
        </button>
      ))}
    </div>
  );
}
