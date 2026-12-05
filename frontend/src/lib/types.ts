export type Audience = 'MUJER' | 'HOMBRE' | 'UNISEX'
export type Role = 'CUSTOMER' | 'ADMIN'
export type CartStatus = 'ACTIVE' | 'CHECKED_OUT' | 'MERGED'
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
export type PaymentStatus = 'PENDING' | 'AUTHORIZED' | 'CAPTURED' | 'FAILED' | 'REFUNDED'

export interface Category {
  id: number
  name: string
}

export interface Product {
  id: number
  name: string
  description: string | null
  price: number
  stock: number
  category: Category | null
  imageUrl: string | null
  audience: Audience | null
}

export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface User {
  id: number
  email: string
  role: Role
  createdAt: string
}

export interface AuthResponse {
  token: string
  tokenType: string
  expiresIn: number
  user: User
}

export interface CartItem {
  id: number
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface Cart {
  id: number
  token: string
  status: CartStatus
  items: CartItem[]
  subtotal: number
  createdAt: string
  updatedAt: string
  checkedOutAt: string | null
}

export interface Address {
  recipientName: string
  street: string
  city: string
  state: string
  postalCode: string
  country: string
  phone: string
}

export interface OrderItem {
  id: number
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

export interface Order {
  publicId: string
  status: OrderStatus
  customerEmail: string
  shippingAddress: Address | null
  items: OrderItem[]
  subtotal: number
  shippingCost: number
  discount: number
  total: number
  currency: string
  notes: string | null
  createdAt: string
}

export interface Payment {
  publicId: string
  orderPublicId: string
  provider: string
  status: PaymentStatus
  amount: number
  currency: string
  transactionId: string | null
  createdAt: string
  updatedAt: string
}

export interface CheckoutRequest {
  email: string
  notes?: string
  shippingAddress?: Address
}

export interface ProductFilters {
  categoryId?: number
  audience?: Audience
  minPrice?: number
  maxPrice?: number
  sort?: 'price_asc' | 'price_desc'
  name?: string
  page?: number
  size?: number
}

export interface ProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
}
