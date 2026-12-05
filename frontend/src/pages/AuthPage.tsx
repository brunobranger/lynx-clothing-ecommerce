import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Field } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { ApiError, errorMessage } from '../lib/api'

/** Solo rutas internas: evita open-redirects vía ?next=. */
export function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}

export default function AuthPage() {
  const { user, login, register } = useAuth()
  const { itemCount } = useCart()
  const { notify } = useToast()
  const navigate = useNavigate()
  const [sp] = useSearchParams()
  const next = safeNext(sp.get('next'))

  const [mode, setMode] = useState<'login' | 'register'>(sp.get('modo') === 'registro' ? 'register' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})

  if (user) return <Navigate to={next} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setFields({})
    setBusy(true)
    try {
      if (mode === 'login') await login(email.trim(), password)
      else await register(email.trim(), password)
      notify(mode === 'login' ? '¡Hola de nuevo!' : 'Cuenta creada. ¡Bienvenido/a!')
      navigate(next, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) setError('Email o contraseña incorrectos.')
        else if (err.status === 409) setError('Ya existe una cuenta con ese email. Probá ingresando.')
        else {
          setFields(err.fieldErrors)
          setError(Object.keys(err.fieldErrors).length ? null : errorMessage(err))
        }
      } else setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const isLogin = mode === 'login'

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-serif text-4xl">{isLogin ? 'Ingresar' : 'Crear cuenta'}</h1>
      {itemCount > 0 && (
        <p className="mt-3 rounded-sm bg-accent/60 px-3 py-2 text-sm">
          Tu carrito ({itemCount} {itemCount === 1 ? 'producto' : 'productos'}) se conserva al {isLogin ? 'ingresar' : 'registrarte'}.
        </p>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fields.email}
        />
        <Field
          label="Contraseña"
          type="password"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          required
          minLength={isLogin ? undefined : 8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password}
        />
        {!isLogin && <p className="-mt-2 text-xs text-muted">Mínimo 8 caracteres.</p>}

        {error && (
          <p role="alert" className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" className="w-full" loading={busy} disabled={!email || !password}>
          {isLogin ? 'Ingresar' : 'Crear cuenta'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isLogin ? '¿Primera vez?' : '¿Ya tenés cuenta?'}{' '}
        <button
          className="font-semibold text-ink underline"
          onClick={() => {
            setMode(isLogin ? 'register' : 'login')
            setError(null)
            setFields({})
          }}
        >
          {isLogin ? 'Creá tu cuenta' : 'Ingresá'}
        </button>
      </p>
    </div>
  )
}
