import { liveQuery } from 'dexie'
import { readable, type Readable } from 'svelte/store'

/**
 * Subscribe to a Dexie query and keep a Svelte store in sync.
 * Usage: `const txs = fromDexie(() => db.transactions.toArray())`
 */
export function fromDexie<T>(fn: () => T | Promise<T>): Readable<T> {
  return readable<T | undefined>(undefined, (set) => {
    const sub = liveQuery(fn).subscribe({
      next: (value) => set(value as T),
      error: (err) => console.error('dexie liveQuery error', err),
    })
    return () => sub.unsubscribe()
  }) as unknown as Readable<T>
}
