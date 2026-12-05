import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button, EmptyBlock, Field, LinkButton, LoadingBlock } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { api, ApiError, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Address } from '../lib/types'

const EMPTY_ADDRESS: Address = {
  recipientName: '',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'AR',
  phone: '',
}

/** Busca el error de un campo aunque el back lo nombre "shippingAddress.street". */
function fieldError(errors: Record<string, string>, name: string): string | undefined {
  const key = Object.keys(errors).find((k) => k === name || k.endsWith(`.${name}`))
  return key ? errors[key] : undefined
}

export default function Checkout() {
  const { user, loading: authLoading } = useAuth()
  const { cart, loading: cartLoading, reset } = useCart()
  const { notify } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState(user?.email ?? '')
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string>>({})
  const [stockConflict, setStockConflict] = useState(false)

  if (authLoading || (cartLoading && !cart)) return <LoadingBlock />

  // El pago exige JWT, así que pedimos cuenta antes del checkout (el carrito invitado se fusiona al ingresar).
  if (!user) return <Navigate to="/ingresar?next=/checkout" replace />

  if (!cart || cart.items.length === 0)
    return (
      <EmptyBlock title="No hay nada para pagar">
        <LinkButton to="/catalogo" className="mt-6" arrow>
          Ir a la tienda
        </LinkButton>
      </EmptyBlock>
    )

  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setAddress((a) => ({ ...a, [k]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setFields({})
    setStockConflict(false)
    setBusy(true)

    let orderId: string | null = null
    try {
      // 1) Checkout: congela precios y descuenta stock.
      const order = await api.checkout({
        email: email.trim(),
        notes: notes.trim() || undefined,
        shippingAddress: { ...address, country: address.country.trim().toUpperCase() },
      })
      orderId = order.publicId
      // El carrito pasó a CHECKED_OUT: pedimos uno nuevo.
      void reset()

      // 2) Pago simulado (no se recolectan datos de tarjeta).
      const payment = await api.createPayment(order.publicId, 'CARD')
      await api.capturePayment(payment.publicId)

      notify('¡Pago aprobado! Gracias por tu compra.')
      navigate(`/pedido/${order.publicId}`, { replace: true })
    } catch (err) {
      if (orderId) {
        // La orden existe pero el pago falló: la persona puede reintentar desde el detalle del pedido.
        notify('Creamos tu pedido, pero el pago no se completó. Podés reintentarlo.', 'error')
        navigate(`/pedido/${orderId}`, { replace: true })
        return
      }
      if (err instanceof ApiError) {
        setFields(err.fieldErrors)
        setStockConflict(err.isConflict)
        setError(Object.keys(err.fieldErrors).length ? 'Revisá los campos marcados.' : errorMessage(err))
      } else setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-serif text-4xl md:text-5xl">Finalizar compra</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_360px]">
        <form onSubmit={onSubmit} className="space-y-8" noValidate>
          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em]">Contacto</h2>
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldError(fields, 'email')}
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em]">Dirección de envío</h2>
            <Field
              label="Nombre y apellido"
              autoComplete="name"
              required
              value={address.recipientName}
              onChange={set('recipientName')}
              error={fieldError(fields, 'recipientName')}
            />
            <Field
              label="Calle y número"
              autoComplete="street-address"
              required
              value={address.street}
              onChange={set('street')}
              error={fieldError(fields, 'street')}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Ciudad"
                autoComplete="address-level2"
                required
                value={address.city}
                onChange={set('city')}
                error={fieldError(fields, 'city')}
              />
              <Field
                label="Provincia"
                autoComplete="address-level1"
                required
                value={address.state}
                onChange={set('state')}
                error={fieldError(fields, 'state')}
              />
              <Field
                label="Código postal"
                autoComplete="postal-code"
                required
                value={address.postalCode}
                onChange={set('postalCode')}
                error={fieldError(fields, 'postalCode')}
              />
              <Field
                label="País (código)"
                autoComplete="country"
                required
                maxLength={2}
                value={address.country}
                onChange={set('country')}
                error={fieldError(fields, 'country')}
              />
            </div>
            <Field
              label="Teléfono"
              type="tel"
              autoComplete="tel"
              required
              value={address.phone}
              onChange={set('phone')}
              error={fieldError(fields, 'phone')}
            />
            <Field label="Notas para la entrega (opcional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </section>

          <section className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.2em]">Pago</h2>
            <p className="rounded-sm border border-dashed border-ink/40 bg-white p-4 text-sm">
              <strong>Pago simulado.</strong> Este entorno todavía no tiene pasarela: al confirmar, el pedido se paga
              automáticamente. No ingreses datos de tarjeta reales.
            </p>
          </section>

          {error && (
            <div role="alert" className="rounded-sm bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}{' '}
              {stockConflict && (
                <Link to="/carrito" className="font-semibold underline">
                  Revisar carrito
                </Link>
              )}
            </div>
          )}

          <Button type="submit" className="w-full" loading={busy}>
            Confirmar y pagar {formatPrice(cart.subtotal)}
          </Button>
        </form>

        <aside className="h-fit space-y-4 bg-white p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em]">Tu pedido</h2>
          <ul className="space-y-3 text-sm">
            {cart.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span>
                  {i.productName} <span className="text-muted">× {i.quantity}</span>
                </span>
                <span className="tabular-nums">{formatPrice(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line pt-4 font-bold">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatPrice(cart.subtotal)}</span>
          </div>
          <p className="text-xs text-muted">El costo de envío (si corresponde) se confirma en el pedido.</p>
          <Link to="/carrito" className="block text-xs underline">
            Editar carrito
          </Link>
        </aside>
      </div>
    </div>
  )
}
