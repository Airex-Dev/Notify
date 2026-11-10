export type ImportData = {
  transactions?: unknown[]
  notes?: unknown[]
  events?: unknown[]
  habits?: unknown[]
  habitChecks?: unknown[]
  settings?: unknown[]
}

export function validateImport(data: unknown): data is ImportData {
  if (!data || typeof data !== 'object') return false
  const d = data as Record<string, unknown>
  const arrays = ['transactions', 'notes', 'events', 'habits', 'habitChecks', 'settings']
  for (const k of arrays) {
    if (d[k] !== undefined && !Array.isArray(d[k])) return false
  }
  return true
}

export function validateTransaction(t: unknown): boolean {
  if (!t || typeof t !== 'object') return false
  const x = t as Record<string, unknown>
  return (
    (x.type === 'expense' || x.type === 'income') &&
    typeof x.amount === 'number' &&
    x.amount > 0 &&
    typeof x.category === 'string' &&
    typeof x.date === 'string'
  )
}
