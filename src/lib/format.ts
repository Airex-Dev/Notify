import type { Readable } from 'svelte/store'

export const today = (): string => toISO(new Date())

export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: string, delta: number): string {
  const d = fromISO(iso)
  d.setDate(d.getDate() + delta)
  return toISO(d)
}

export function monthLabel(iso: string): string {
  return fromISO(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

export function dayLabel(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return fromISO(iso).toLocaleDateString(undefined, opts)
}

export function isSameMonth(a: string, b: string): boolean {
  return a.slice(0, 7) === b.slice(0, 7)
}

export const currency = (): string => 'DA'

export function money(n: number): string {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  const formatted = abs.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return `${sign}${currency()}${formatted}`
}

export function shortMoney(n: number): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}${currency()}${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1000) return `${sign}${currency()}${(abs / 1000).toFixed(1)}k`
  return `${sign}${currency()}${abs.toLocaleString()}`
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  const days = Math.floor(hr / 24)
  if (days < 7) return `${days}d ago`
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms = 300) {
  let t: ReturnType<typeof setTimeout>
  return (...args: A) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
}

export type Unsub = () => void
export type Store<T> = Readable<T>
