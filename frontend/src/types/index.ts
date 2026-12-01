export type UserRole = 'Customer' | 'Seller' | 'Admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  storeName?: string | null;
  isSellerApproved: boolean;
  phone?: string | null;
  defaultAddress?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  user: User;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
  createdByUserId: number;
  createdBy?: { id: number; name: string; email: string; storeName?: string | null } | null;
  category: string;
  brand: string;
  description: string;
  imageUrl: string;
  averageRating: number;
  reviewCount: number;
  isActive: boolean;
}

export interface Review {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface WishlistItem {
  id: number;
  productId: number;
  product: Product;
  createdAt: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  sellerId: number;
  sellerName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  commissionAmount: number;
  sellerPayout: number;
  fulfillmentStatus: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  status: string;
  subTotal: number;
  shippingFee: number;
  commissionAmount: number;
  totalAmount: number;
  currency: string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  trackingNumber?: string | null;
  estimatedDelivery?: string | null;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  createdAt: string;
}

export interface CreateOrderResponse {
  orderId: number;
  orderNumber: string;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amountInPaise: number;
  currency: string;
  totalAmount: number;
}

export interface ReturnRequest {
  id: number;
  orderId: number;
  orderNumber: string;
  orderItemId: number;
  productName: string;
  customerId: number;
  customerName: string;
  reason: string;
  status: string;
  adminNote?: string | null;
  createdAt: string;
}

export interface SellerAnalytics {
  grossRevenue: number;
  totalCommission: number;
  netPayout: number;
  totalOrders: number;
  totalUnitsSold: number;
  activeProducts: number;
  lowStockProducts: number;
}

export interface AdminAnalytics {
  totalGmv: number;
  totalCommissionRevenue: number;
  totalOrders: number;
  paidOrders: number;
  pendingReturns: number;
  commissionRatePercent: number;
}

export interface CartItem {
  product: Product;
  qty: number;
}
