import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { errorMessage } from '../lib/api'
import { audienceLabel, formatPrice, imageSrc } from '../lib/format'
import type { Product } from '../lib/types'
import { Button } from './ui'

export function ProductImage({ product, className = '' }: { product: Pick<Product, 'name' | 'imageUrl'>; className?: string }) {
  const src = imageSrc(product.imageUrl)
  return (
    <div className={`overflow-hidden bg-line ${className}`}>
      {src ? (
        <img
          src={src}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center font-serif text-4xl text-muted/60">L</div>
      )}
    </div>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  const { notify } = useToast()
  const [busy, setBusy] = useState(false)
  const soldOut = product.stock <= 0

  async function handleAdd() {
    setBusy(true)
    try {
      await add(product.id, 1)
      notify(`${product.name} está en tu carrito`)
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="group flex flex-col">
      <Link to={`/producto/${product.id}`} className="relative block">
        <ProductImage product={product} className="aspect-[4/5] w-full" />
        {soldOut && (
          <span className="absolute left-2 top-2 rounded-sm bg-ink px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-paper">
            Agotado
          </span>
        )}
        {!soldOut && product.stock <= 3 && (
          <span className="absolute left-2 top-2 rounded-sm bg-accent px-2 py-1 text-[11px] font-semibold uppercase tracking-wider">
            Últimas {product.stock}
          </span>
        )}
      </Link>
      <div className="mt-3 flex-1">
        <p className="text-[11px] uppercase tracking-widest text-muted">
          {[product.category?.name, product.audience && audienceLabel[product.audience]].filter(Boolean).join(' · ')}
        </p>
        <Link to={`/producto/${product.id}`} className="mt-1 block text-sm font-semibold leading-snug hover:underline">
          {product.name}
        </Link>
        <p className="mt-1 text-sm tabular-nums">{formatPrice(product.price)}</p>
      </div>
      <Button variant="solid" className="mt-3 w-full !py-2.5 !text-xs" disabled={soldOut} loading={busy} onClick={handleAdd}>
        {soldOut ? 'Sin stock' : 'Agregar'}
      </Button>
    </article>
  )
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  )
}
