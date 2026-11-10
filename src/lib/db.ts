import Dexie, { type EntityTable } from 'dexie'

export type TxType = 'expense' | 'income'

export interface Transaction {
  id?: number
  type: TxType
  amount: number // always stored in whole currency units (float ok)
  category: string
  note?: string
  date: string // YYYY-MM-DD
  createdAt: number
}

export type NoteKind = 'inbox' | 'daily'

export interface Note {
  id?: number
  kind: NoteKind
  text: string
  tags: string[]
  date: string // YYYY-MM-DD (daily notes / grouping)
  done?: boolean
  createdAt: number
  updatedAt: number
}

export interface CalendarEvent {
  id?: number
  title: string
  date: string // YYYY-MM-DD
  time?: string // HH:mm, undefined = all day
  minutesBefore?: number // reminder offset, undefined = no reminder
  remind: boolean
  done?: boolean
  createdAt: number
}

export interface Habit {
  id?: number
  name: string
  icon: string
  archived?: boolean
  createdAt: number
}

export interface HabitCheck {
  id?: number
  habitId: number
  date: string // YYYY-MM-DD
}

export interface Setting {
  key: string
  value: unknown
}

export const CATEGORIES = [
  { name: 'Food', icon: 'utensils' },
  { name: 'Transport', icon: 'bus' },
  { name: 'Shopping', icon: 'shopping-bag' },
  { name: 'Bills', icon: 'receipt' },
  { name: 'Fun', icon: 'gamepad' },
  { name: 'Health', icon: 'pill' },
  { name: 'Home', icon: 'house' },
  { name: 'Other', icon: 'package' },
] as const

export const INCOME_CATEGORIES = [
  { name: 'Salary', icon: 'briefcase' },
  { name: 'Freelance', icon: 'laptop' },
  { name: 'Gift', icon: 'gift' },
  { name: 'Other', icon: 'package' },
] as const

export const categoryIcon = (name: string): string =>
  [...CATEGORIES, ...INCOME_CATEGORIES].find((c) => c.name === name)?.icon ?? 'package'

const db = new Dexie('notify') as Dexie & {
  transactions: EntityTable<Transaction, 'id'>
  notes: EntityTable<Note, 'id'>
  events: EntityTable<CalendarEvent, 'id'>
  habits: EntityTable<Habit, 'id'>
  habitChecks: EntityTable<HabitCheck, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  transactions: '++id, type, category, date, createdAt',
  notes: '++id, kind, date, updatedAt',
  events: '++id, date, remind',
  habits: '++id, name, archived',
  habitChecks: '++id, habitId, [habitId+date], date',
  settings: 'key',
})

db.version(2).stores({
  transactions: '++id, type, category, date, createdAt',
  notes: '++id, kind, date, updatedAt',
  events: '++id, date, remind',
  habits: '++id, name, archived',
  habitChecks: '++id, habitId, &[habitId+date], date',
  settings: 'key',
})

export { db }

/* ---------- settings helpers ---------- */

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row === undefined ? fallback : (row.value as T)
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}
