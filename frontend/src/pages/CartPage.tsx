import { useQueries } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { TrashIcon } from '../components/Icons'
import { ProductImage } from '../components/ProductCard'
import { Button, EmptyBlock, LinkButton, LoadingBlock, Stepper } from '../components/ui'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { api, errorMessage } from '../lib/api'
import { formatPrice } from '../lib/format'

export default function CartPage() {
  const { cart, loading, setQuantity, remove, clear } = useCart()
  const { notify } = useToast()
  const [pending, setPending] = useState<number | 'all' | null>(null)

  // Traemos cada producto para mostrar foto y respetar el stock en el selector.
  const products = useQueries({
    queries: (cart?.items ?? []).map((i) => ({
      queryKey: ['product', i.productId],
      queryFn: () => api.product(i.productId),
      staleTime: 30_000,
    })),
  })

  async function run(key: number | 'all', fn: () => Promise<void>) {
    setPending(key)
    try {
      await fn()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setPending(null)
    }
  }

  if (loading && !cart) return <LoadingBlock />

  if (!cart || cart.items.length === 0)
    return (
      <EmptyBlock title="Tu carrito está vacío">
        <p>Todavía no agregaste nada.</p>
        <LinkButton to="/catalogo" className="mt-6" arrow>
          Ir a la tienda
        </LinkButton>
      </EmptyBlock>
    )

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <h1 className="font-serif text-4xl md:text-5xl">Tu carrito</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-line border-y border-line">
          {cart.items.map((item, idx) => {
            const product = products[idx]?.data
            const max = product ? Math.max(1, product.stock) : item.quantity
            const busy = pending === item.id
            return (
              <li key={item.id} className="flex gap-4 py-5">
                <Link to={`/producto/${item.productId}`} className="group block w-24 shrink-0 sm:w-28">
                  <ProductImage
                    product={{ name: item.productName, imageUrl: product?.imageUrl ?? null }}
                    className="aspect-[4/5] w-full"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link to={`/producto/${item.productId}`} className="font-semibold hover:underline">
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-sm tabular-nums text-muted">{formatPrice(item.unitPrice)} c/u</p>
                    </div>
                    <p className="font-semibold tabular-nums">{formatPrice(item.subtotal)}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    {max > 1 || item.quantity > 1 ? (
                      <Stepper
                        value={item.quantity}
                        max={max}
                        disabled={busy}
                        onChange={(q) => run(item.id, () => setQuantity(item.id, q))}
                      />
                    ) : (
                      <span className="text-xs uppercase tracking-widest text-muted">Pieza única</span>
                    )}
                    <button
                      className="flex items-center gap-1 text-xs text-muted hover:text-red-600 disabled:opacity-40"
                      disabled={busy}
                      onClick={() => run(item.id, () => remove(item.id))}
                    >
                      <TrashIcon width={16} height={16} /> Quitar
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <aside className="h-fit space-y-4 bg-white p-6">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em]">Resumen</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Envío</dt>
              <dd className="text-muted">Se calcula al confirmar</dd>
            </div>
          </dl>
          <div className="flex justify-between border-t border-line pt-4 text-lg font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatPrice(cart.subtotal)}</span>
          </div>
          <LinkButton to="/checkout" className="w-full" arrow>
            Finalizar compra
          </LinkButton>
          <Button
            variant="ghost"
            className="w-full !text-xs"
            loading={pending === 'all'}
            disabled={pending !== null}
            onClick={() => run('all', clear)}
          >
            Vaciar carrito
          </Button>
        </aside>
      </div>
    </div>
  )
}
