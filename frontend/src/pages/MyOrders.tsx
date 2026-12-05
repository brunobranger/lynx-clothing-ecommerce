import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { EmptyBlock, ErrorBlock, LinkButton, LoadingBlock, Pagination } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { api, errorMessage } from '../lib/api'
import { formatDate, formatPrice, orderStatusLabel } from '../lib/format'

export default function MyOrders() {
  const { user, loading } = useAuth()
  const [page, setPage] = useState(0)

  const orders = useQuery({
    queryKey: ['orders', user?.id, page],
    queryFn: () => api.orders(page, 10),
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
  })

  if (loading) return <LoadingBlock />
  if (!user) return <Navigate to="/ingresar?next=/mis-pedidos" replace />

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6">
      <h1 className="font-serif text-4xl md:text-5xl">Mis pedidos</h1>

      {orders.isLoading && <LoadingBlock />}
      {orders.error && <ErrorBlock message={errorMessage(orders.error)} onRetry={() => orders.refetch()} />}
      {orders.data && orders.data.content.length === 0 && (
        <EmptyBlock title="Todavía no hiciste ningún pedido">
          <LinkButton to="/catalogo" className="mt-6" arrow>
            Ir a la tienda
          </LinkButton>
        </EmptyBlock>
      )}

      {orders.data && orders.data.content.length > 0 && (
        <>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {orders.data.content.map((o) => (
              <li key={o.publicId}>
                <Link to={`/pedido/${o.publicId}`} className="flex items-center justify-between gap-4 py-4 hover:bg-ink/[0.03]">
                  <div>
                    <p className="text-sm font-semibold">{formatDate(o.createdAt)}</p>
                    <p className="text-xs text-muted">
                      {o.items.reduce((n, i) => n + i.quantity, 0)} {o.items.length === 1 && o.items[0].quantity === 1 ? 'artículo' : 'artículos'} ·{' '}
                      <span className="font-mono">{o.publicId.slice(0, 8)}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums">{formatPrice(o.total)}</p>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted">
                      {orderStatusLabel[o.status] ?? o.status}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={orders.data.page} totalPages={orders.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
