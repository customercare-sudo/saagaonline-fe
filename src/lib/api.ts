const BASE_URL = import.meta.env.VITE_API_URL || 'https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev';
// Rewards/points is a separate API (own Gateway), authorised by the same Cognito pool
const REWARDS_BASE_URL = import.meta.env.VITE_REWARDS_API_URL || 'https://e9m93l9ca5.execute-api.ap-southeast-1.amazonaws.com/dev';

import { authService } from './auth';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code?: string,
    message?: string,
    public readonly body?: unknown
  ) {
    super(message || `API Error: ${status}`);
    this.name = 'ApiError';
  }
}

class ApiClient {
  constructor(private readonly baseUrl: string = BASE_URL) {}

  private readonly apiKey = import.meta.env.VITE_API_KEY || 'PS6yscP59p41QJb30ZYQGkIhAcVzgCwaSBgEqqne';

  private async ensureFreshToken(requiresAuth: boolean): Promise<void> {
    if (!requiresAuth) return;
    const token = localStorage.getItem('idToken');
    if (!token) return;
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        // Refresh if token expires within the next 5 minutes
        if (payload.exp && Date.now() >= (payload.exp * 1000) - 5 * 60 * 1000) {
          await authService.refreshSession();
        }
      }
    } catch {
      // Proceed with existing token if decode/refresh fails
    }
  }

  private getAuthHeader(): HeadersInit {
    const token = localStorage.getItem('idToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  private getBaseHeaders(requiresAuth: boolean): HeadersInit {
    return {
      'Content-Type': 'application/json',
      'x-api-key': this.apiKey,
      ...(requiresAuth ? this.getAuthHeader() : {}),
    };
  }

  async get<T>(endpoint: string, requiresAuth = false): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${this.baseUrl}${endpoint}`, { headers });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }

  async post<T>(endpoint: string, data: unknown, requiresAuth = true): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      // Surface the backend's structured error (e.g. MIN_ORDER_NOT_MET) when there is one
      const body = await response.json().catch(() => null);
      throw new ApiError(response.status, body?.code, body?.message || body?.error, body);
    }
    return response.json();
  }

  async put<T>(endpoint: string, data: unknown, requiresAuth = true): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }

  async delete<T>(endpoint: string, requiresAuth = true): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method: 'DELETE',
      headers,
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }
}

export const api = new ApiClient();
export const rewardsClient = new ApiClient(REWARDS_BASE_URL);

let _allProductsCache: Product[] | null = null;
let _allProductsCacheTime = 0;
let _allProductsInflight: Promise<Product[]> | null = null;
const PRODUCTS_CACHE_TTL = 5 * 60 * 1000;

// The backend returns `price` as the LIST price and puts the sale price in
// `discountedPrice` (hasDiscount/discountPercent set). Most of the UI, the cart
// and checkout read `price`, so fold the sale price into it here: `price` becomes
// what the customer pays and `originalPrice` keeps the struck-through list price.
// Idempotent — an already-normalized product is returned unchanged.
// Cart/wishlist items carry the raw DB product (no computed discountedPrice), so
// fall back to deriving it from discountPercent when the field is absent.
export function normalizeProduct<T extends Product>(p: T): T {
  if (!p || typeof p.price !== 'number') return p;
  const percent = p.discountPercent || 0;
  const discounted =
    typeof p.discountedPrice === 'number'
      ? p.discountedPrice
      : percent > 0
        ? parseFloat((p.price * (1 - percent / 100)).toFixed(2))
        : p.price;
  if (discounted > 0 && discounted < p.price) {
    return {
      ...p,
      originalPrice: p.price,
      discountedPrice: discounted,
      price: discounted,
      hasDiscount: true,
      discount: percent || Math.round((1 - discounted / p.price) * 100),
    };
  }
  return p;
}

export const normalizeProducts = (list: Product[] | undefined): Product[] => (list || []).map(normalizeProduct);

export const isInStock = (p: Product) => p.inStock !== false && p.stock > 0;
export const isOnDeal = (p: Product) => !!p.originalPrice && p.originalPrice > p.price;

const normalizeProductsResponse = (res: ProductsResponse): ProductsResponse => ({
  ...res,
  products: normalizeProducts(res.products),
});

// Products API
export const productsApi = {
  getAll: async (params?: { limit?: number; category?: string; featured?: boolean; sort?: string; lastKey?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.category) searchParams.set('category', params.category);
    if (params?.featured) searchParams.set('featured', 'true');
    if (params?.sort) searchParams.set('sort', params.sort);
    if (params?.lastKey) searchParams.set('lastKey', params.lastKey);
    const query = searchParams.toString();
    return normalizeProductsResponse(await api.get<ProductsResponse>(`/products${query ? `?${query}` : ''}`, false));
  },
  getAllCached: (): Promise<Product[]> => {
    if (_allProductsCache && Date.now() - _allProductsCacheTime < PRODUCTS_CACHE_TTL) {
      return Promise.resolve(_allProductsCache);
    }
    if (_allProductsInflight) {
      return _allProductsInflight;
    }
    _allProductsInflight = (async () => {
      try {
        const all: Product[] = [];
        let lastKey: string | undefined;
        let page = 0;
        do {
          const res = await productsApi.getAll({ limit: 500, lastKey });
          all.push(...(res.products || []));
          lastKey = res.lastKey;
          page++;
        } while (lastKey && page < 20);
        _allProductsCache = all;
        _allProductsCacheTime = Date.now();
        return all;
      } finally {
        _allProductsInflight = null;
      }
    })();
    return _allProductsInflight;
  },
  searchLocal: async (q: string, limit?: number): Promise<Product[]> => {
    const lower = q.toLowerCase();
    const all = (await productsApi.getAllCached()).filter(isInStock);
    const nameMatches = all.filter((p) => p.name.toLowerCase().includes(lower));
    const otherMatches = all.filter(
      (p) =>
        !p.name.toLowerCase().includes(lower) &&
        (p.brand?.toLowerCase().includes(lower) ||
          p.description?.toLowerCase().includes(lower) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(lower)))
    );
    const results = [...nameMatches, ...otherMatches];
    return limit ? results.slice(0, limit) : results;
  },
  getById: async (id: string) => normalizeProduct(await api.get<Product>(`/products/${id}`, false)),
  search: async (q: string, limit?: number) => {
    const params = new URLSearchParams({ q });
    if (limit) params.set('limit', limit.toString());
    return normalizeProductsResponse(await api.get<ProductsResponse>(`/products/search?${params}`, false));
  },
  getByCategory: async (category: string) =>
    normalizeProductsResponse(await api.get<ProductsResponse>(`/products/category/${category}`, false)),
};

// Categories API
export const categoriesApi = {
  getAll: () => api.get<CategoriesResponse>('/categories', false),
};

// Cart API
export const cartApi = {
  get: async () => {
    const cart = await api.get<CartResponse>('/cart', true);
    // Server totals use the list price; reprice with the discounted price so the
    // cart, checkout and payment amount match what the product cards showed.
    const items = (cart.items || []).map((item) => {
      if (!item.product) return item;
      const product = normalizeProduct(item.product);
      return product === item.product
        ? item
        : { ...item, product, subtotal: parseFloat((product.price * item.quantity).toFixed(2)) };
    });
    const repriced = items.some((item, i) => item !== cart.items[i]);
    return {
      ...cart,
      items,
      total: repriced ? parseFloat(items.reduce((sum, i) => sum + (i.subtotal || 0), 0).toFixed(2)) : cart.total,
    };
  },
  add: (productId: string, quantity: number) => api.post<CartItemResponse>('/cart', { productId, quantity }),
  update: (productId: string, quantity: number) => api.put<CartItemResponse>(`/cart/${productId}`, { quantity }),
  remove: (productId: string) => api.delete<{ message: string }>(`/cart/${productId}`),
  clear: () => api.delete<{ message: string }>('/cart'),
  moveToWishlist: (productId: string) => api.post<WishlistItemResponse>(`/cart/${productId}/move-to-wishlist`, {}),
};

// App/store reviews (one review per user; POST creates or updates it)
export interface AppReview {
  id?: string;
  rating: number;
  comment?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string;
  hasComment: boolean;
  displayName: string;
  createdAt: string;
  updatedAt?: string;
  isCurrentUser?: boolean;
}

export interface PublicReviewsPagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PublicReviewsSummary {
  averageRating: number | null;
  totalCount: number;
  distribution: {
    4: number;
    5: number;
  };
}

export interface PublicReviewsResponse {
  reviews: PublicReview[];
  pagination: PublicReviewsPagination;
  summary: PublicReviewsSummary;
}

export const reviewsApi = {
  getPublic: (params?: { page?: number; limit?: number }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();
    return api.get<PublicReviewsResponse>(`/reviews${query ? `?${query}` : ''}`, false);
  },
  getMine: () => api.get<{ review: AppReview | null }>('/reviews/me', true),
  submit: (data: { rating: number; comment?: string }) => api.post<{ message?: string; review?: AppReview }>('/reviews', data),
};

// Wishlist API
export const wishlistApi = {
  get: async () => {
    const res = await api.get<WishlistResponse>('/wishlist', true);
    return { ...res, items: (res.items || []).map((i) => (i.product ? { ...i, product: normalizeProduct(i.product) } : i)) };
  },
  add: (productId: string) => api.post<WishlistItemResponse>('/wishlist', { productId }),
  remove: (productId: string) => api.delete<{ message: string }>(`/wishlist/${productId}`),
  clear: () => api.delete<{ message: string }>('/wishlist'),
  moveToCart: (productId: string, quantity = 1) => api.post<CartItemResponse>(`/wishlist/${productId}/move-to-cart`, { quantity }),
};

// Orders API
export const ordersApi = {
  create: (data: CreateOrderRequest) => api.post<OrderResponse>('/orders', data),
  getAll: (params?: { limit?: number; status?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.status) searchParams.set('status', params.status);
    const query = searchParams.toString();
    return api.get<OrdersResponse>(`/orders${query ? `?${query}` : ''}`, true);
  },
  getById: (orderId: string) => api.get<Order>(`/orders/${orderId}`, true),
  updateStatus: (orderId: string, status: string) => api.put<Order>(`/orders/${orderId}/status`, { status }),
  cancel: (orderId: string) => api.post<Order>(`/orders/${orderId}/cancel`, {}),
};

// Coupons API
export const couponsApi = {
  validate: (code: string, orderTotal: number) =>
    api.post<CouponValidationResponse>('/coupons/validate', { code, orderTotal }),
};

// Promotions API
export const promotionsApi = {
  getActive: () => api.get<ActivePromotionResponse>('/promotions/active', false),
};

// Payment API
export const paymentApi = {
  // `checkout` is saved server-side so the Stripe webhook can create the order
  // even if this browser never makes it back (PayNow bank-app switch, closed tab)
  createIntent: (amount: number, currency = 'sgd', paymentMethodType?: string, checkout?: PaymentCheckout) =>
    api.post<PaymentIntentResponse>('/payment/intent', {
      amount,
      currency,
      ...(paymentMethodType ? { paymentMethodType } : {}),
      ...(checkout ? { checkout } : {}),
    }),
  confirm: (paymentIntentId: string) => api.post<PaymentConfirmResponse>('/payment/confirm', { paymentIntentId }),
};

// Addresses API
export const addressesApi = {
  getAll: () => api.get<AddressesResponse>('/addresses', true),
  create: (data: CreateAddressRequest) => api.post<AddressResponse>('/addresses', data),
  update: (addressId: string, data: Partial<CreateAddressRequest>) => api.put<AddressResponse>(`/addresses/${addressId}`, data),
  delete: (addressId: string) => api.delete<{ message: string }>(`/addresses/${addressId}`),
};

// User Profile API
export const userApi = {
  getProfile: () => api.get<UserProfile>('/user/profile', true),
  updateProfile: (data: Partial<UserProfile>) => api.put<UserProfile>('/user/profile', data),
  acceptConsent: (version: string) => api.post<ConsentResponse>('/user/consent', { version }),
};

// Shipping Dates API
export const shippingDatesApi = {
  getAvailable: () => api.get<ShippingDatesResponse>('/shipping-dates/available', false),
};

// Types
export interface ShippingDate {
  date: string;
  orderWindowCloseDate?: string;
  slots?: string[];
}

export interface ShippingDatesResponse {
  dates: ShippingDate[];
  nextAvailable?: string;
  orderWindowCloseDate?: string;
}

export interface CouponValidationResponse {
  valid: boolean;
  error?: string;
  coupon?: {
    couponId: string;
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
    description?: string;
  };
  discount?: {
    discountAmount: number;
    originalTotal: number;
    finalTotal: number;
  };
}

export interface PromotionItem {
  couponId?: string;
  code?: string;
  description?: string;
  discountType?: 'percentage' | 'fixed';
  discountValue?: number;
  minOrderAmount?: number;
  minPurchaseAmount?: number;
  maxDiscountAmount?: number;
  autoApply?: boolean;
  perCustomerLimit?: number;
  usageCount?: number;
  usageLimit?: number;
  remaining?: number;
  soldOut?: boolean;
}

// Shape is defensive since usage counters may come back nested under
// `promotion` or flattened at the top level depending on backend version.
// Newer backend also returns `promotions` (array of all active offers);
// `promotion` stays as a mirror of `promotions[0]` for back-compat.
export interface ActivePromotionResponse {
  active?: boolean;
  promotions?: PromotionItem[] | null;
  promotion?: PromotionItem | null;
  usageCount?: number;
  usageLimit?: number;
  remaining?: number;
}
export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  subCategory?: string;
  brand: string;
  unit: string;
  weight: string;
  price: number;
  originalPrice?: number;
  discountedPrice?: number;
  discountPercent?: number;
  hasDiscount?: boolean;
  currency: string;
  stock: number;
  inStock: boolean;
  imageUrl: string;
  images?: string[];
  sku: string;
  tags?: string[];
  featured?: boolean;
  discount?: number;
  rating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export interface ProductsResponse {
  products: Product[];
  lastKey?: string;
  count: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  productCount: number;
  imageUrl?: string;
  featured?: boolean;
}

export interface CategoriesResponse {
  categories: Category[];
  count: number;
}

export interface CartItem {
  userId: string;
  productId: string;
  quantity: number;
  addedAt: string;
  updatedAt: string;
  product: Product;
  subtotal: number;
}

export interface CartResponse {
  items: CartItem[];
  itemCount: number;
  total: number;
}

export interface CartItemResponse {
  message: string;
  item: CartItem;
}

export interface WishlistItem {
  userId: string;
  productId: string;
  addedAt: string;
  product: Product;
}

export interface WishlistResponse {
  items: WishlistItem[];
  itemCount: number;
}

export interface WishlistItemResponse {
  message: string;
  item: WishlistItem;
}

export interface ShippingAddress {
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode: string;
  phone: string;
}

export interface CreateOrderRequest {
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    subtotal: number;
  }[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  paymentIntentId?: string;
  totalAmount: number;
  subtotal?: number;
  couponId?: string;
  couponCode?: string;
  discountAmount?: number;
  notes?: string;
  shippingDateId?: string;
}

export interface Order {
  orderId: string;
  userId: string;
  items: CartItem[];
  shippingAddress: ShippingAddress;
  paymentMethod: string;
  paymentIntentId?: string;
  totalAmount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  estimatedDelivery?: string;
}

export interface OrderResponse {
  message: string;
  order: Order;
}

export interface OrdersResponse {
  orders: Order[];
  count: number;
}

export interface PaymentCheckout {
  items: { productId: string; name: string; price: number; imageUrl: string; quantity: number; subtotal: number }[];
  shippingAddress: {
    fullName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    postalCode: string;
    phone: string;
  };
  notes?: string;
  shippingDateId?: string;
  scheduledDeliveryDate?: string | null;
  couponId?: string;
  couponCode?: string;
  discountAmount?: number;
}

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  qrImageUrl?: string;
  hostedInstructionsUrl?: string;
}

export interface PaymentConfirmResponse {
  success: boolean;
  paymentIntentId: string;
}

export interface Address {
  addressId: string;
  userId: string;
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode: string;
  phone: string;
  isDefault: boolean;
}

export interface AddressesResponse {
  addresses: Address[];
  count: number;
}

export interface CreateAddressRequest {
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode: string;
  phone: string;
  isDefault?: boolean;
}

export interface AddressResponse {
  message: string;
  address: Address;
}

export interface UserProfile {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
  // Terms & Privacy consent, decided by the server (read-only: never sent back in updateProfile)
  consent?: { version: string; acceptedAt: string } | null;
  consentRequired?: boolean;
  currentConsentVersion?: string;
}

export interface ConsentResponse {
  consent: { version: string; acceptedAt: string };
}
