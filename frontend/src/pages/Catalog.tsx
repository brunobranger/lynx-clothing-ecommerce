import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductGrid } from '../components/ProductCard'
import { Button, EmptyBlock, ErrorBlock, LoadingBlock, Pagination } from '../components/ui'
import { api, errorMessage } from '../lib/api'
import { audienceLabel } from '../lib/format'
import type { Audience, ProductFilters } from '../lib/types'

const AUDIENCES: Audience[] = ['MUJER', 'HOMBRE', 'UNISEX']
const PAGE_SIZE = 12

function parseFilters(sp: URLSearchParams): ProductFilters & { q?: string } {
  const num = (k: string) => {
    const v = sp.get(k)
    if (v === null || v === '') return undefined
    const n = Number(v)
    return Number.isFinite(n) ? n : undefined
  }
  const aud = sp.get('audience')?.toUpperCase()
  const sort = sp.get('sort')
  return {
    categoryId: num('categoryId'),
    audience: AUDIENCES.includes(aud as Audience) ? (aud as Audience) : undefined,
    minPrice: num('minPrice'),
    maxPrice: num('maxPrice'),
    sort: sort === 'price_asc' || sort === 'price_desc' ? sort : undefined,
    name: sp.get('q') ?? undefined,
    page: Math.max(0, num('page') ?? 0),
  }
}

export default function Catalog() {
  const [sp, setSp] = useSearchParams()
  const filters = parseFilters(sp)
  const searching = Boolean(filters.name?.trim())

  const categories = useQuery({ queryKey: ['categories'], queryFn: api.categories })

  const products = useQuery({
    queryKey: ['products', 'catalog', filters],
    queryFn: () => api.products({ ...filters, size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  })

  // Los campos de precio se editan localmente y se aplican con el botón (evita una request por tecla).
  const [minInput, setMinInput] = useState(sp.get('minPrice') ?? '')
  const [maxInput, setMaxInput] = useState(sp.get('maxPrice') ?? '')
  useEffect(() => {
    setMinInput(sp.get('minPrice') ?? '')
    setMaxInput(sp.get('maxPrice') ?? '')
  }, [sp])

  function update(changes: Record<string, string | null>, resetPage = true) {
    const next = new URLSearchParams(sp)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    if (resetPage) next.delete('page')
    setSp(next)
  }

  const activeCategory = categories.data?.find((c) => c.id === filters.categoryId)
  const title = searching
    ? `Resultados para “${filters.name}”`
    : [activeCategory?.name, filters.audience && audienceLabel[filters.audience]].filter(Boolean).join(' · ') || 'Toda la tienda'

  const chip = (active: boolean) =>
    `rounded-sm border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition ${
      active ? 'border-ink bg-ink text-paper' : 'border-line bg-white hover:border-ink'
    }`

  const hasFilters = Boolean(
    filters.categoryId || filters.audience || filters.minPrice !== undefined || filters.maxPrice !== undefined || filters.sort || searching,
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl md:text-5xl">{title}</h1>
          {products.data && (
            <p className="mt-1 text-sm text-muted">
              {products.data.totalElements} {products.data.totalElements === 1 ? 'producto' : 'productos'}
            </p>
          )}
        </div>
        {/* /search del back no ordena ni filtra por precio */}
        {!searching && (
          <label className="text-sm">
            <span className="sr-only">Ordenar</span>
            <select
              value={filters.sort ?? ''}
              onChange={(e) => update({ sort: e.target.value || null })}
              className="rounded-sm border border-line bg-white px-3 py-2 text-sm"
            >
              <option value="">Orden por defecto</option>
              <option value="price_asc">Menor precio</option>
              <option value="price_desc">Mayor precio</option>
            </select>
          </label>
        )}
      </header>

      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="space-y-8" aria-label="Filtros">
          <div>
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]">Categoría</h2>
            <div className="flex flex-wrap gap-2">
              <button className={chip(!filters.categoryId)} onClick={() => update({ categoryId: null })}>
                Todas
              </button>
              {categories.data?.map((c) => (
                <button
                  key={c.id}
                  className={chip(filters.categoryId === c.id)}
                  onClick={() => update({ categoryId: String(c.id) })}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]">Para</h2>
            <div className="flex flex-wrap gap-2">
              <button className={chip(!filters.audience)} onClick={() => update({ audience: null })}>
                Todos
              </button>
              {AUDIENCES.map((a) => (
                <button key={a} className={chip(filters.audience === a)} onClick={() => update({ audience: a })}>
                  {audienceLabel[a]}
                </button>
              ))}
            </div>
          </div>

          {!searching && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                update({ minPrice: minInput || null, maxPrice: maxInput || null })
              }}
            >
              <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]">Precio (ARS)</h2>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="Mín"
                  value={minInput}
                  onChange={(e) => setMinInput(e.target.value)}
                  aria-label="Precio mínimo"
                  className="w-full rounded-sm border border-line bg-white px-2 py-2 text-sm"
                />
                <span className="text-muted">–</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  placeholder="Máx"
                  value={maxInput}
                  onChange={(e) => setMaxInput(e.target.value)}
                  aria-label="Precio máximo"
                  className="w-full rounded-sm border border-line bg-white px-2 py-2 text-sm"
                />
              </div>
              <Button type="submit" variant="outline" className="mt-3 w-full !py-2 !text-xs">
                Aplicar
              </Button>
            </form>
          )}

          {hasFilters && (
            <Button variant="ghost" className="w-full !text-xs underline" onClick={() => setSp(new URLSearchParams())}>
              Limpiar filtros
            </Button>
          )}
        </aside>

        <section aria-live="polite" className={products.isPlaceholderData ? 'opacity-60 transition' : 'transition'}>
          {products.isLoading && <LoadingBlock />}
          {products.error && <ErrorBlock message={errorMessage(products.error)} onRetry={() => products.refetch()} />}
          {products.data && products.data.content.length === 0 && (
            <EmptyBlock title="No encontramos nada">Probá con otros filtros o limpiá la búsqueda.</EmptyBlock>
          )}
          {products.data && products.data.content.length > 0 && (
            <>
              <ProductGrid products={products.data.content} />
              <Pagination
                page={products.data.page}
                totalPages={products.data.totalPages}
                onChange={(p) => {
                  update({ page: p === 0 ? null : String(p) }, false)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
