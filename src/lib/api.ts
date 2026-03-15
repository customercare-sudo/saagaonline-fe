const BASE_URL = 'https://cfrgxy85j4.execute-api.ap-southeast-1.amazonaws.com/dev';

class ApiClient {
  private readonly apiKey = 'PS6yscP59p41QJb30ZYQGkIhAcVzgCwaSBgEqqne';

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
    const headers = this.getBaseHeaders(requiresAuth);

    const response = await fetch(`${BASE_URL}${endpoint}`, { headers });
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    return response.json();
  }

  async post<T>(endpoint: string, data: unknown, requiresAuth = true): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(requiresAuth ? this.getAuthHeader() : {}),
    };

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
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(requiresAuth ? this.getAuthHeader() : {}),
    };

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
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(requiresAuth ? this.getAuthHeader() : {}),
    };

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

// Products API
export const productsApi = {
  getAll: (params?: { limit?: number; category?: string; featured?: boolean; sort?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    if (params?.category) searchParams.set('category', params.category);
    if (params?.featured) searchParams.set('featured', 'true');
    if (params?.sort) searchParams.set('sort', params.sort);
    const query = searchParams.toString();
    return api.get<ProductsResponse>(`/products${query ? `?${query}` : ''}`, false);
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

// Payment API
export const paymentApi = {
  createIntent: (amount: number, currency = 'sgd') => api.post<PaymentIntentResponse>('/payment/intent', { amount, currency }),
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
