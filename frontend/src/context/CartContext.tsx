import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from '../lib/api'
import { storage } from '../lib/storage'
import type { Cart } from '../lib/types'
import { useAuth } from './AuthContext'

interface CartState {
  cart: Cart | null
  itemCount: number
  loading: boolean
  add: (productId: number, quantity?: number) => Promise<void>
  setQuantity: (itemId: number, quantity: number) => Promise<void>
  remove: (itemId: number) => Promise<void>
  clear: () => Promise<void>
  /** Descarta el carrito local y trae/crea uno nuevo (después de un checkout). */
  reset: () => Promise<void>
}

const CartContext = createContext<CartState | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const [loading, setLoading] = useState(true)
  // Evita crear dos carritos de invitado si se hacen dos "agregar" seguidos.
  const creating = useRef<Promise<string> | null>(null)

  const isAuthed = user !== null

  /** Token con el que hay que identificarse: solo los invitados mandan X-Cart-Token. */
  const guestToken = useCallback(() => (isAuthed ? null : storage.getCartToken()), [isAuthed])

  const ensureGuestToken = useCallback(async (): Promise<string | null> => {
    if (isAuthed) return null
    const existing = storage.getCartToken()
    if (existing) return existing
    if (!creating.current) {
      creating.current = api
        .createCart()
        .then((c) => {
          storage.setCartToken(c.token)
          setCart(c)
          return c.token
        })
        .finally(() => {
          creating.current = null
        })
    }
    return creating.current
  }, [isAuthed])

  /** Carga el carrito actual. Si no existe o quedó inservible, crea uno nuevo. */
  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (isAuthed) {
        try {
          setCart(await api.cart())
        } catch (e) {
          if (e instanceof ApiError && e.status === 404) setCart(await api.createCart())
          else throw e
        }
        return
      }

      const token = storage.getCartToken()
      if (!token) {
        setCart(null)
        return
      }
      try {
        const c = await api.cart(token)
        if (c.status !== 'ACTIVE') {
          // Carrito ya cobrado o fusionado: arrancamos de cero.
          storage.setCartToken(null)
          setCart(null)
        } else {
          setCart(c)
        }
      } catch (e) {
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          storage.setCartToken(null)
          setCart(null)
        } else {
          throw e
        }
      }
    } catch {
      setCart(null)
    } finally {
      setLoading(false)
    }
  }, [isAuthed])

  // Recargar cuando se resuelve la sesión o cambia el usuario (login/logout dispara el merge).
  useEffect(() => {
    if (authLoading) return
    void load()
  }, [authLoading, user?.id, load])

  const add = useCallback(
    async (productId: number, quantity = 1) => {
      const token = await ensureGuestToken()
      setCart(await api.addToCart(productId, quantity, token))
    },
    [ensureGuestToken],
  )

  const setQuantity = useCallback(
    async (itemId: number, quantity: number) => {
      setCart(await api.updateCartItem(itemId, quantity, guestToken()))
    },
    [guestToken],
  )

  const remove = useCallback(
    async (itemId: number) => {
      setCart(await api.removeCartItem(itemId, guestToken()))
    },
    [guestToken],
  )

  const clear = useCallback(async () => {
    setCart(await api.clearCart(guestToken()))
  }, [guestToken])

  const reset = useCallback(async () => {
    if (!isAuthed) storage.setCartToken(null)
    setCart(null)
    await load()
  }, [isAuthed, load])

  const itemCount = useMemo(() => cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0, [cart])

  const value = useMemo(
    () => ({ cart, itemCount, loading, add, setQuantity, remove, clear, reset }),
    [cart, itemCount, loading, add, setQuantity, remove, clear, reset],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartState {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return ctx
}
