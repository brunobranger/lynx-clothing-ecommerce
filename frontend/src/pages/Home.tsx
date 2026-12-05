import { useQueries, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { ProductGrid, ProductImage } from '../components/ProductCard'
import { ReturnIcon, ShieldIcon, TagIcon, TruckIcon } from '../components/Icons'
import { ErrorBlock, LinkButton, LoadingBlock } from '../components/ui'
import { api, errorMessage } from '../lib/api'
import { imageSrc } from '../lib/format'

const BENEFITS = [
  { icon: TruckIcon, title: 'Envíos a todo el país', text: 'Despachamos tu pedido con seguimiento' },
  { icon: ShieldIcon, title: 'Piezas revisadas', text: 'Cada prenda se controla a mano' },
  { icon: TagIcon, title: 'Precios justos', text: 'Moda con historia, sin sobreprecio' },
  { icon: ReturnIcon, title: 'Compra segura', text: 'Stock y pedido siempre al día' },
]

function Hero() {
  const { data } = useQuery({ queryKey: ['products', 'hero'], queryFn: () => api.products({ size: 3 }) })
  const items = data?.content ?? []

  return (
    <section className="bg-ink text-paper">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:px-6 md:py-20">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">Nuevos ingresos</p>
          <h1 className="mt-4 text-5xl font-extrabold uppercase leading-[0.95] tracking-tight md:text-7xl">
            Ropa con
            <br />
            <span className="font-serif font-normal normal-case italic text-accent">historia.</span>
          </h1>
          <p className="mt-6 max-w-md text-paper/70">
            Piezas seleccionadas a mano, listas para una segunda vida. Elegí la tuya antes de que se agote.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton to="/catalogo" variant="accent" arrow>
              Ver tienda
            </LinkButton>
            <LinkButton to="/catalogo?sort=price_asc" variant="outline" className="!border-paper !text-paper hover:!bg-paper hover:!text-ink">
              Menor precio
            </LinkButton>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3" aria-hidden={items.length === 0}>
          {(items.length ? items : [null, null, null]).map((p, i) => (
            <Link
              key={p?.id ?? i}
              to={p ? `/producto/${p.id}` : '/catalogo'}
              className={`group block ${i === 1 ? 'mt-8' : i === 2 ? 'mt-3' : ''}`}
            >
              <ProductImage product={p ?? { name: '', imageUrl: null }} className="aspect-[3/5] w-full" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function Benefits() {
  return (
    <section className="border-b border-line bg-white">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-6 md:grid-cols-4 md:px-6">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-3">
            <Icon className="mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">{title}</p>
              <p className="text-xs text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Categories() {
  const { data: categories, isLoading, error, refetch } = useQuery({ queryKey: ['categories'], queryFn: api.categories })

  // Una foto representativa por categoría: el primer producto que tenga imagen.
  const covers = useQueries({
    queries: (categories ?? []).map((c) => ({
      queryKey: ['products', 'cover', c.id],
      queryFn: () => api.products({ categoryId: c.id, size: 1 }),
    })),
  })

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
      <SectionTitle>Comprá por categoría</SectionTitle>
      {isLoading && <LoadingBlock />}
      {error && <ErrorBlock message={errorMessage(error)} onRetry={() => refetch()} />}
      {categories && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((c, i) => {
            const cover = covers[i]?.data?.content[0]
            const src = imageSrc(cover?.imageUrl)
            return (
              <Link key={c.id} to={`/catalogo?categoryId=${c.id}`} className="group relative block aspect-[3/4] overflow-hidden bg-line">
                {src && (
                  <img
                    src={src}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-paper">
                  <p className="text-sm font-bold uppercase tracking-widest">{c.name}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-widest text-accent opacity-0 transition group-hover:opacity-100">
                    Ver todo →
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}

function Trending() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['products', 'home'],
    queryFn: () => api.products({ size: 8, sort: 'price_desc' }),
  })

  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 md:px-6">
      <SectionTitle>Lo más buscado</SectionTitle>
      {isLoading && <LoadingBlock />}
      {error && <ErrorBlock message={errorMessage(error)} onRetry={() => refetch()} />}
      {data && <ProductGrid products={data.content} />}
      <div className="mt-10 text-center">
        <LinkButton to="/catalogo" variant="outline" arrow>
          Ver todo el catálogo
        </LinkButton>
      </div>
    </section>
  )
}

function Promos() {
  const promos = [
    { to: '/catalogo?audience=MUJER', kicker: 'Para ella', title: 'Mujer', tone: 'bg-ink text-paper' },
    { to: '/catalogo?audience=HOMBRE', kicker: 'Para él', title: 'Hombre', tone: 'bg-accent text-ink' },
    { to: '/catalogo?audience=UNISEX', kicker: 'Para todos', title: 'Unisex', tone: 'bg-white text-ink border border-line' },
  ]
  return (
    <section className="mx-auto grid max-w-7xl gap-3 px-4 pb-16 md:grid-cols-3 md:px-6">
      {promos.map((p) => (
        <Link key={p.to} to={p.to} className={`group flex min-h-48 flex-col justify-between p-6 ${p.tone}`}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] opacity-70">{p.kicker}</p>
          <div className="flex items-end justify-between">
            <p className="font-serif text-5xl italic">{p.title}</p>
            <span className="text-2xl transition group-hover:translate-x-1">→</span>
          </div>
        </Link>
      ))}
    </section>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-8 text-center text-sm font-bold uppercase tracking-[0.3em]">{children}</h2>
}

export default function Home() {
  return (
    <>
      <Hero />
      <Benefits />
      <Categories />
      <Trending />
      <Promos />
    </>
  )
}
