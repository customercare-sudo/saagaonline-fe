const BASE_URL = 'https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev';

import { authService } from './auth';

class ApiClient {
  private readonly apiKey = 'PS6yscP59p41QJb30ZYQGkIhAcVzgCwaSBgEqqne';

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

    const response = await fetch(`${BASE_URL}${endpoint}`, { headers });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }

  async post<T>(endpoint: string, data: unknown, requiresAuth = true): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }

  async put<T>(endpoint: string, data: unknown, requiresAuth = true): Promise<T> {
    await this.ensureFreshToken(requiresAuth);
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${BASE_URL}${endpoint}`, {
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

    const response = await fetch(`${BASE_URL}${endpoint}`, {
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

let _allProductsCache: Product[] | null = null;
let _allProductsCacheTime = 0;
let _allProductsInflight: Promise<Product[]> | null = null;
const PRODUCTS_CACHE_TTL = 5 * 60 * 1000;

// Products API
export const productsApi = {
  getAll: (params?: { limit?: number; category?: string; featured?: boolean; sort?: string; lastKey?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.category) searchParams.set('category', params.category);
    if (params?.featured) searchParams.set('featured', 'true');
    if (params?.sort) searchParams.set('sort', params.sort);
    if (params?.lastKey) searchParams.set('lastKey', params.lastKey);
    const query = searchParams.toString();
    return api.get<ProductsResponse>(`/products${query ? `?${query}` : ''}`, false);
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
    const all = await productsApi.getAllCached();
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
  getById: (id: string) => api.get<Product>(`/products/${id}`, false),
  search: (q: string, limit?: number) => {
    const params = new URLSearchParams({ q });
    if (limit) params.set('limit', limit.toString());
    return api.get<ProductsResponse>(`/products/search?${params}`, false);
  },
  getByCategory: (category: string) => api.get<ProductsResponse>(`/products/category/${category}`, false),
};

// Categories API
export const categoriesApi = {
  getAll: () => api.get<CategoriesResponse>('/categories', false),
};

// Cart API
export const cartApi = {
  get: () => api.get<CartResponse>('/cart', true),
  add: (productId: string, quantity: number) => api.post<CartItemResponse>('/cart', { productId, quantity }),
  update: (productId: string, quantity: number) => api.put<CartItemResponse>(`/cart/${productId}`, { quantity }),
  remove: (productId: string) => api.delete<{ message: string }>(`/cart/${productId}`),
  clear: () => api.delete<{ message: string }>('/cart'),
  moveToWishlist: (productId: string) => api.post<WishlistItemResponse>(`/cart/${productId}/move-to-wishlist`, {}),
};

// Wishlist API
export const wishlistApi = {
  get: () => api.get<WishlistResponse>('/wishlist', true),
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
  createIntent: (amount: number, currency = 'sgd', paymentMethodType?: string) =>
    api.post<PaymentIntentResponse>('/payment/intent', { amount, currency, ...(paymentMethodType ? { paymentMethodType } : {}) }),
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

// Shape is defensive since usage counters may come back nested under
// `promotion` or flattened at the top level depending on backend version.
export interface ActivePromotionResponse {
  active?: boolean;
  promotion?: {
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
  } | null;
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
}
