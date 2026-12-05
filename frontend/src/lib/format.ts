const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

const money = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 0,
})

export const formatPrice = (n: number) => money.format(n)

/** Las URLs de imagen del back son relativas (/images/...). */
export function imageSrc(url: string | null | undefined): string | null {
  if (!url) return null
  if (/^https?:\/\//i.test(url)) return url
  return `${API_URL}${url}`
}

export function formatDate(iso: string): string {
  // LocalDateTime sin zona: lo mostramos tal cual, en hora local.
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' })
}

export const audienceLabel: Record<string, string> = {
  MUJER: 'Mujer',
  HOMBRE: 'Hombre',
  UNISEX: 'Unisex',
}

export const orderStatusLabel: Record<string, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmada',
  SHIPPED: 'Enviada',
  DELIVERED: 'Entregada',
  CANCELLED: 'Cancelada',
}
