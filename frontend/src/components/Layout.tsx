import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { BagIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from './Icons'

const NAV = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/catalogo', label: 'Tienda', end: true },
  { to: '/catalogo?audience=MUJER', label: 'Mujer' },
  { to: '/catalogo?audience=HOMBRE', label: 'Hombre' },
  { to: '/catalogo?audience=UNISEX', label: 'Unisex' },
]

function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className={`font-serif text-3xl leading-none tracking-tight ${light ? 'text-paper' : 'text-ink'}`}>
      Etiqueta<span className="text-accent">.</span>
    </Link>
  )
}

function Header() {
  const { user, logout } = useAuth()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const [userOpen, setUserOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setUserOpen(false)
  }, [location.pathname, location.search])

  function submitSearch(e: FormEvent) {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo')
    setQ('')
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[13px] font-semibold uppercase tracking-[0.14em] transition hover:opacity-60 ${isActive ? 'underline underline-offset-8' : ''}`

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <div className="flex items-center gap-3">
          <button className="md:hidden" onClick={() => setMenuOpen((o) => !o)} aria-label="Menú" aria-expanded={menuOpen}>
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <Logo />
        </div>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Principal">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              // NavLink compara solo el path; para los links con query marcamos activo a mano.
              className={({ isActive }) =>
                linkClass({
                  isActive: n.to.includes('?')
                    ? location.pathname + location.search === n.to
                    : n.to === '/catalogo'
                      ? isActive && !location.search.includes('audience=')
                      : isActive,
                })
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <button className="rounded-full p-2 hover:bg-ink/5" onClick={() => setSearchOpen((o) => !o)} aria-label="Buscar">
            <SearchIcon />
          </button>

          <div className="relative">
            {user ? (
              <button
                className="rounded-full p-2 hover:bg-ink/5"
                onClick={() => setUserOpen((o) => !o)}
                aria-label="Mi cuenta"
                aria-expanded={userOpen}
              >
                <UserIcon />
              </button>
            ) : (
              <Link to="/ingresar" className="block rounded-full p-2 hover:bg-ink/5" aria-label="Ingresar">
                <UserIcon />
              </Link>
            )}
            {user && userOpen && (
              <div className="absolute right-0 top-11 w-56 rounded-sm border border-line bg-white p-2 text-sm shadow-lg">
                <p className="truncate px-3 py-2 text-xs text-muted">{user.email}</p>
                <Link to="/mis-pedidos" className="block rounded-sm px-3 py-2 hover:bg-ink/5">
                  Mis pedidos
                </Link>
                <button
                  className="block w-full rounded-sm px-3 py-2 text-left hover:bg-ink/5"
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>

          <Link to="/carrito" className="relative rounded-full p-2 hover:bg-ink/5" aria-label={`Carrito (${itemCount})`}>
            <BagIcon />
            {itemCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-accent">
                {itemCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {searchOpen && (
        <form onSubmit={submitSearch} className="border-t border-line bg-paper px-4 py-3 md:px-6">
          <div className="mx-auto flex max-w-7xl items-center gap-3">
            <SearchIcon className="text-muted" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar remeras, camperas, jeans…"
              className="w-full bg-transparent py-2 text-sm outline-none"
              aria-label="Buscar productos"
            />
          </div>
        </form>
      )}

      {menuOpen && (
        <nav className="border-t border-line bg-paper px-4 py-4 md:hidden" aria-label="Móvil">
          <ul className="space-y-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="block py-2 text-sm font-semibold uppercase tracking-widest">
                  {n.label}
                </Link>
              </li>
            ))}
            {user && (
              <li>
                <Link to="/mis-pedidos" className="block py-2 text-sm font-semibold uppercase tracking-widest">
                  Mis pedidos
                </Link>
              </li>
            )}
          </ul>
        </nav>
      )}
    </header>
  )
}

function Footer() {
  const col = 'space-y-2 text-sm text-paper/70'
  const h = 'mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-paper'
  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4 md:px-6">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-sm text-paper/70">
            Ropa con historia. Piezas elegidas una por una, listas para tener una segunda vida.
          </p>
        </div>
        <div>
          <h3 className={h}>Tienda</h3>
          <ul className={col}>
            <li><Link to="/catalogo" className="hover:text-accent">Todo</Link></li>
            <li><Link to="/catalogo?audience=MUJER" className="hover:text-accent">Mujer</Link></li>
            <li><Link to="/catalogo?audience=HOMBRE" className="hover:text-accent">Hombre</Link></li>
            <li><Link to="/catalogo?audience=UNISEX" className="hover:text-accent">Unisex</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={h}>Mi cuenta</h3>
          <ul className={col}>
            <li><Link to="/ingresar" className="hover:text-accent">Ingresar</Link></li>
            <li><Link to="/mis-pedidos" className="hover:text-accent">Mis pedidos</Link></li>
            <li><Link to="/carrito" className="hover:text-accent">Carrito</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={h}>Compra segura</h3>
          <ul className={col}>
            <li>Pagos simulados en este entorno de prueba.</li>
            <li>Stock actualizado en tiempo real.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-paper/10 py-5 text-center text-xs text-paper/50">
        © {new Date().getFullYear()} Etiqueta. Todos los derechos reservados.
      </div>
    </footer>
  )
}

export function Layout() {
  const location = useLocation()
  // Al cambiar de página volvemos arriba (salvo cambios de filtros dentro del catálogo).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <div className="bg-ink px-4 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.2em] text-paper">
        Envíos a todo el país · Piezas únicas, stock limitado
      </div>
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
