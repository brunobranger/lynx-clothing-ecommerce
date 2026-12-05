import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckIcon } from '../components/Icons'
import { Button, EmptyBlock, ErrorBlock, LinkButton, LoadingBlock } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { api, ApiError, errorMessage } from '../lib/api'
import { formatDate, formatPrice, orderStatusLabel } from '../lib/format'

export default function OrderPage() {
  const { publicId = '' } = useParams()
  const { user } = useAuth()
  const { notify } = useToast()
  const qc = useQueryClient()
  const [paying, setPaying] = useState(false)

  const order = useQuery({
    queryKey: ['order', publicId],
    queryFn: () => api.order(publicId),
    retry: (count, err) => !(err instanceof ApiError && err.isNotFound) && count < 2,
  })

  // Los pagos solo los ve el dueño (o ADMIN). Si responde 403/401 simplemente no los mostramos.
  const payments = useQuery({
    queryKey: ['payments', publicId, user?.id],
    queryFn: () => api.orderPayments(publicId),
    enabled: Boolean(user) && order.isSuccess,
    retry: false,
  })

  if (order.isLoading) return <LoadingBlock />
  if (order.error instanceof ApiError && order.error.isNotFound)
    return (
      <EmptyBlock title="No encontramos ese pedido">
        <Link to="/" className="underline">
          Volver al inicio
        </Link>
      </EmptyBlock>
    )
  if (order.error || !order.data) return <ErrorBlock message={errorMessage(order.error)} onRetry={() => order.refetch()} />

  const o = order.data
  const captured = payments.data?.some((p) => p.status === 'CAPTURED') ?? false
  const canPay = Boolean(user) && payments.isSuccess && !captured && o.status !== 'CANCELLED'

  async function pay() {
    setPaying(true)
    try {
      // Reutilizamos un pago pendiente si quedó uno; si no, creamos otro.
      const pending = payments.data?.find((p) => p.status === 'PENDING' || p.status === 'AUTHORIZED')
      const payment = pending ?? (await api.createPayment(o.publicId, 'CARD'))
      await api.capturePayment(payment.publicId)
      notify('¡Pago aprobado!')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['payments', publicId] }),
        qc.invalidateQueries({ queryKey: ['order', publicId] }),
      ])
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <header className="text-center">
        {captured ? (
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent">
            <CheckIcon width={28} height={28} />
          </span>
        ) : null}
        <h1 className="mt-4 font-serif text-4xl md:text-5xl">{captured ? '¡Gracias por tu compra!' : 'Tu pedido'}</h1>
        <p className="mt-2 text-sm text-muted">
          Pedido <span className="font-mono text-xs">{o.publicId}</span> · {formatDate(o.createdAt)}
        </p>
        <p className="mt-3 inline-block rounded-sm bg-ink px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-paper">
          {orderStatusLabel[o.status] ?? o.status}
        </p>
      </header>

      {canPay && (
        <div className="mt-8 rounded-sm border border-ink bg-white p-5 text-center">
          <p className="font-semibold">Este pedido todavía no está pago.</p>
          <p className="mt-1 text-sm text-muted">Pago simulado por {formatPrice(o.total)}.</p>
          <Button className="mt-4" loading={paying} onClick={pay}>
            Pagar ahora
          </Button>
        </div>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.2em]">Productos</h2>
        <ul className="divide-y divide-line border-y border-line">
          {o.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
              <Link to={`/producto/${i.productId}`} className="hover:underline">
                {i.productName} <span className="text-muted">× {i.quantity}</span>
              </Link>
              <span className="tabular-nums">{formatPrice(i.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
          <Row label="Subtotal" value={formatPrice(o.subtotal)} />
          <Row label="Envío" value={o.shippingCost ? formatPrice(o.shippingCost) : 'Gratis'} />
          {o.discount > 0 && <Row label="Descuento" value={`− ${formatPrice(o.discount)}`} />}
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatPrice(o.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {o.shippingAddress && (
          <section>
            <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em]">Envío a</h2>
            <address className="text-sm not-italic leading-relaxed text-muted">
              {o.shippingAddress.recipientName}
              <br />
              {o.shippingAddress.street}
              <br />
              {o.shippingAddress.city}, {o.shippingAddress.state} ({o.shippingAddress.postalCode})
              <br />
              {o.shippingAddress.country} · {o.shippingAddress.phone}
            </address>
          </section>
        )}
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em]">Contacto</h2>
          <p className="text-sm text-muted">{o.customerEmail}</p>
          {o.notes && <p className="mt-2 text-sm text-muted">Notas: {o.notes}</p>}
        </section>
      </div>

      {payments.data && payments.data.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.2em]">Pagos</h2>
          <ul className="space-y-1 text-sm text-muted">
            {payments.data.map((p) => (
              <li key={p.publicId}>
                {p.provider} · {p.status} · {formatPrice(p.amount)}
                {p.transactionId && <span className="font-mono text-xs"> · {p.transactionId}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <LinkButton to="/catalogo" arrow>
          Seguir comprando
        </LinkButton>
        {user && (
          <LinkButton to="/mis-pedidos" variant="outline">
            Mis pedidos
          </LinkButton>
        )}
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}
