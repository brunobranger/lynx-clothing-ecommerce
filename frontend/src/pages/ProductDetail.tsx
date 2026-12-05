import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ProductImage } from '../components/ProductCard'
import { Button, EmptyBlock, ErrorBlock, LoadingBlock, Stepper } from '../components/ui'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { api, ApiError, errorMessage } from '../lib/api'
import { audienceLabel, formatPrice } from '../lib/format'

export default function ProductDetail() {
  const { id } = useParams()
  const productId = Number(id)
  const navigate = useNavigate()
  const { cart, add } = useCart()
  const { notify } = useToast()
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState<'add' | 'buy' | null>(null)

  const { data: product, isLoading, error, refetch } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => api.product(productId),
    enabled: Number.isInteger(productId),
    retry: (count, err) => !(err instanceof ApiError && err.isNotFound) && count < 2,
  })

  if (!Number.isInteger(productId)) return <EmptyBlock title="Producto inválido" />
  if (isLoading) return <LoadingBlock />
  if (error instanceof ApiError && error.isNotFound)
    return (
      <EmptyBlock title="Este producto no existe">
        <Link to="/catalogo" className="underline">
          Volver a la tienda
        </Link>
      </EmptyBlock>
    )
  if (error || !product) return <ErrorBlock message={errorMessage(error)} onRetry={() => refetch()} />

  // El back rechaza (409) si la suma supera el stock, así que limitamos lo que se puede agregar.
  const inCart = cart?.items.find((i) => i.productId === product.id)?.quantity ?? 0
  const available = Math.max(0, product.stock - inCart)
  const soldOut = product.stock <= 0
  const maxQty = Math.max(1, available)
  const safeQty = Math.min(qty, maxQty)

  async function handleAdd(buyNow: boolean) {
    if (!product) return
    setBusy(buyNow ? 'buy' : 'add')
    try {
      await add(product.id, safeQty)
      if (buyNow) navigate('/carrito')
      else {
        notify(`Agregaste ${safeQty} × ${product.name}`)
        setQty(1)
      }
    } catch (e) {
      notify(errorMessage(e), 'error')
      // Si el stock cambió, refrescamos para mostrar el valor real.
      if (e instanceof ApiError && e.isConflict) void refetch()
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <nav className="mb-6 text-xs uppercase tracking-widest text-muted" aria-label="Migas de pan">
        <Link to="/catalogo" className="hover:text-ink">
          Tienda
        </Link>
        {product.category && (
          <>
            {' / '}
            <Link to={`/catalogo?categoryId=${product.category.id}`} className="hover:text-ink">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <ProductImage product={product} className="aspect-[4/5] w-full" />

        <div className="md:py-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-muted">
            {[product.category?.name, product.audience && audienceLabel[product.audience]].filter(Boolean).join(' · ')}
          </p>
          <h1 className="mt-2 font-serif text-4xl leading-tight md:text-5xl">{product.name}</h1>
          <p className="mt-4 text-2xl font-semibold tabular-nums">{formatPrice(product.price)}</p>

          {product.description && <p className="mt-6 max-w-prose leading-relaxed text-muted">{product.description}</p>}

          <p className="mt-6 text-sm">
            {soldOut ? (
              <span className="font-semibold text-red-600">Agotado</span>
            ) : product.stock <= 3 ? (
              <span className="font-semibold">¡Últimas {product.stock} unidades!</span>
            ) : (
              <span className="text-muted">{product.stock} disponibles</span>
            )}
          </p>

          {!soldOut && (
            <div className="mt-6 space-y-4">
              {available === 0 ? (
                <p className="rounded-sm border border-line bg-white p-3 text-sm">
                  Ya tenés todo el stock disponible en tu carrito.{' '}
                  <Link to="/carrito" className="font-semibold underline">
                    Ver carrito
                  </Link>
                </p>
              ) : (
                <>
                  {product.stock > 1 && (
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-medium">Cantidad</span>
                      <Stepper value={safeQty} max={maxQty} onChange={setQty} />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <Button className="flex-1" loading={busy === 'add'} disabled={busy !== null} onClick={() => handleAdd(false)}>
                      Agregar al carrito
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1"
                      loading={busy === 'buy'}
                      disabled={busy !== null}
                      onClick={() => handleAdd(true)}
                    >
                      Comprar ahora
                    </Button>
                  </div>
                </>
              )}
              {inCart > 0 && available > 0 && <p className="text-xs text-muted">Ya tenés {inCart} en el carrito.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
