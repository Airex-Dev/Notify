import { writable } from 'svelte/store'

export type Tab =
  | 'dashboard'
  | 'money'
  | 'notes'
  | 'calendar'
  | 'habits'
  | 'settings'

export const tab = writable<Tab>('dashboard')
export const openAddExpense = writable(false)
export const openNewNote = writable(false)
