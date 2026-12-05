import { storage } from './storage'
import type {
  AuthResponse,
  Cart,
  Category,
  CheckoutRequest,
  Order,
  Page,
  Payment,
  ProblemDetail,
  Product,
  ProductFilters,
  User,
} from './types'

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Error normalizado a partir del ProblemDetail (RFC 9457) del back. */
export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }

  get isConflict() {
    return this.status === 409
  }
  get isNotFound() {
    return this.status === 404
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión no es válida o expiró. Iniciá sesión de nuevo.',
  403: 'No tenés permisos para hacer esto.',
  404: 'No encontramos lo que buscabas.',
  405: 'Operación no soportada.',
  409: 'La operación no se pudo completar por un conflicto (por ejemplo, stock insuficiente).',
  500: 'Algo salió mal de nuestro lado. Probá de nuevo en un rato.',
}

export const AUTH_EXPIRED_EVENT = 'etiqueta:auth-expired'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  /** Manda X-Cart-Token (solo tiene sentido para invitados o para el merge en login/register). */
  cartToken?: string | null
  /** Evita adjuntar el JWT (login/register). */
  noAuth?: boolean
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, cartToken, noAuth } = opts

  const url = new URL(`${API_URL}${path}`, window.location.origin)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const jwt = noAuth ? null : storage.getJwt()
  if (jwt) headers.Authorization = `Bearer ${jwt}`
  if (cartToken) headers['X-Cart-Token'] = cartToken

  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'No pudimos conectarnos con el servidor. Revisá que el back esté corriendo en el puerto 8080.')
  }

  if (res.ok) {
    if (res.status === 204) return undefined as T
    const text = await res.text()
    return (text ? JSON.parse(text) : undefined) as T
  }

  let problem: ProblemDetail | undefined
  try {
    problem = (await res.json()) as ProblemDetail
  } catch {
    /* sin cuerpo JSON */
  }

  // Sesión vencida: el token ya no sirve (pero no en login/register, donde 401 = credenciales malas).
  if (res.status === 401 && jwt) {
    storage.setJwt(null)
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
  }

  const message = problem?.detail && problem.detail !== 'Validation failed'
    ? problem.detail
    : (DEFAULT_MESSAGES[res.status] ?? 'Ocurrió un error inesperado.')
  throw new ApiError(res.status, message, problem?.errors ?? {})
}

/** Mensaje presentable para cualquier error capturado. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = Object.values(err.fieldErrors)
    return fields.length > 0 ? fields.join(' · ') : err.message
  }
  return 'Ocurrió un error inesperado.'
}

/* ------------------------------ Catálogo ------------------------------ */

export const api = {
  products: (f: ProductFilters = {}) => {
    const { name, ...rest } = f
    const query = { ...rest, size: rest.size ?? 12, page: rest.page ?? 0 }
    // Con búsqueda por nombre usamos /search, que no acepta precio ni sort.
    if (name && name.trim()) {
      return request<Page<Product>>('/api/products/search', {
        query: {
          name: name.trim(),
          categoryId: query.categoryId,
          audience: query.audience,
          page: query.page,
          size: query.size,
        },
      })
    }
    return request<Page<Product>>('/api/products', { query })
  },

  product: (id: number) => request<Product>(`/api/products/${id}`),

  categories: () => request<Category[]>('/api/categories'),

  /* ------------------------------ Auth ------------------------------ */

  login: (email: string, password: string, cartToken?: string | null) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
      cartToken,
      noAuth: true,
    }),

  register: (email: string, password: string, cartToken?: string | null) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: { email, password },
      cartToken,
      noAuth: true,
    }),

  me: () => request<User>('/api/auth/me'),

  /* ------------------------------ Carrito ------------------------------ */
  // Autenticado: el back usa el carrito activo del usuario (sin X-Cart-Token).
  // Invitado: se identifica por X-Cart-Token.

  createCart: () => request<Cart>('/api/carts', { method: 'POST' }),

  cart: (guestToken?: string | null) => request<Cart>('/api/carts/current', { cartToken: guestToken }),

  addToCart: (productId: number, quantity: number, guestToken?: string | null) =>
    request<Cart>('/api/carts/current/items', {
      method: 'POST',
      body: { productId, quantity },
      cartToken: guestToken,
    }),

  updateCartItem: (itemId: number, quantity: number, guestToken?: string | null) =>
    request<Cart>(`/api/carts/current/items/${itemId}`, {
      method: 'PATCH',
      body: { quantity },
      cartToken: guestToken,
    }),

  removeCartItem: (itemId: number, guestToken?: string | null) =>
    request<Cart>(`/api/carts/current/items/${itemId}`, { method: 'DELETE', cartToken: guestToken }),

  clearCart: (guestToken?: string | null) =>
    request<Cart>('/api/carts/current/items', { method: 'DELETE', cartToken: guestToken }),

  /* ------------------------------ Órdenes ------------------------------ */

  checkout: (data: CheckoutRequest, guestToken?: string | null) =>
    request<Order>('/api/orders', { method: 'POST', body: data, cartToken: guestToken }),

  order: (publicId: string) => request<Order>(`/api/orders/${publicId}`),

  orders: (page = 0, size = 20) => request<Page<Order>>('/api/orders', { query: { page, size } }),

  /* ------------------------------ Pagos (mock) ------------------------------ */

  createPayment: (orderPublicId: string, provider = 'CARD') =>
    request<Payment>(`/api/orders/${orderPublicId}/payments`, {
      method: 'POST',
      body: { provider },
    }),

  capturePayment: (paymentPublicId: string) =>
    request<Payment>(`/api/payments/${paymentPublicId}/capture`, { method: 'PATCH', body: {} }),

  orderPayments: (orderPublicId: string) => request<Payment[]>(`/api/orders/${orderPublicId}/payments`),
}
