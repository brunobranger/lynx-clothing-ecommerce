import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, AUTH_EXPIRED_EVENT } from '../lib/api'
import { storage } from '../lib/storage'
import type { AuthResponse, User } from '../lib/types'

interface AuthState {
  user: User | null
  /** true mientras validamos un JWT guardado al arrancar. */
  loading: boolean
  login: (email: string, password: string) => Promise<User>
  register: (email: string, password: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(() => storage.getJwt() !== null)

  // Restaurar sesión desde el JWT guardado.
  useEffect(() => {
    if (!storage.getJwt()) return
    let cancelled = false
    api
      .me()
      .then((u) => {
        if (!cancelled) setUser(u)
      })
      .catch(() => {
        // 401 ya limpia el token; cualquier otro error: dejamos al usuario como invitado.
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // El cliente HTTP avisa cuando el back responde 401 con un token guardado.
  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired)
  }, [])

  const finishAuth = useCallback((res: AuthResponse) => {
    storage.setJwt(res.token)
    // Si había carrito de invitado, el back lo fusionó (queda MERGED): ya no sirve.
    storage.setCartToken(null)
    setUser(res.user)
    return res.user
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password, storage.getCartToken())
      return finishAuth(res)
    },
    [finishAuth],
  )

  const register = useCallback(
    async (email: string, password: string) => {
      const res = await api.register(email, password, storage.getCartToken())
      return finishAuth(res)
    },
    [finishAuth],
  )

  const logout = useCallback(() => {
    storage.setJwt(null)
    storage.setCartToken(null)
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  return ctx
}
