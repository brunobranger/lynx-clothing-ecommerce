import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { ArrowIcon } from './Icons'

/* ------------------------------ Botones ------------------------------ */

type Variant = 'solid' | 'outline' | 'accent' | 'ghost'

const variants: Record<Variant, string> = {
  solid: 'bg-ink text-paper hover:bg-neutral-800 disabled:hover:bg-ink',
  outline: 'border border-ink text-ink hover:bg-ink hover:text-paper',
  accent: 'bg-accent text-ink hover:brightness-95',
  ghost: 'text-ink hover:bg-ink/5',
}

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-sm px-5 py-3 text-sm font-semibold uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-50'

export function Button({
  variant = 'solid',
  className = '',
  loading,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button className={`${btnBase} ${variants[variant]} ${className}`} disabled={rest.disabled || loading} {...rest}>
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  )
}

export function LinkButton({
  variant = 'solid',
  className = '',
  children,
  arrow,
  ...rest
}: LinkProps & { variant?: Variant; arrow?: boolean }) {
  return (
    <Link className={`${btnBase} ${variants[variant]} ${className}`} {...rest}>
      {children}
      {arrow && <ArrowIcon width={16} height={16} />}
    </Link>
  )
}

/* ------------------------------ Estados ------------------------------ */

export function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-label="Cargando">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function LoadingBlock({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-muted">
      <Spinner />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md py-20 text-center">
      <p className="font-serif text-3xl">Uy, algo falló.</p>
      <p className="mt-2 text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}

export function EmptyBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="font-serif text-3xl">{title}</p>
      {children && <div className="mt-3 text-sm text-muted">{children}</div>}
    </div>
  )
}

/* ------------------------------ Formularios ------------------------------ */

export function Field({
  label,
  error,
  className = '',
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-medium">{label}</span>
      <input
        className={`w-full rounded-sm border bg-white px-3 py-2.5 outline-none transition focus:border-ink ${
          error ? 'border-red-500' : 'border-line'
        }`}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  )
}

export function Stepper({
  value,
  min = 1,
  max,
  onChange,
  disabled,
}: {
  value: number
  min?: number
  max: number
  onChange: (v: number) => void
  disabled?: boolean
}) {
  const btn =
    'flex h-9 w-9 items-center justify-center text-lg leading-none transition hover:bg-ink hover:text-paper disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink'
  return (
    <div className="inline-flex items-center rounded-sm border border-ink" role="group" aria-label="Cantidad">
      <button type="button" className={btn} disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label="Menos">
        −
      </button>
      <span className="w-9 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="Más">
        +
      </button>
    </div>
  )
}

/* ------------------------------ Paginación ------------------------------ */

export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (p: number) => void
}) {
  if (totalPages <= 1) return null
  return (
    <nav className="mt-12 flex items-center justify-center gap-4" aria-label="Paginación">
      <Button variant="outline" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span className="text-sm tabular-nums text-muted">
        {page + 1} / {totalPages}
      </span>
      <Button variant="outline" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Siguiente
      </Button>
    </nav>
  )
}
