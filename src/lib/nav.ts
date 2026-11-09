import { writable } from 'svelte/store'

export type Tab =
  | 'dashboard'
  | 'money'
  | 'notes'
  | 'calendar'
  | 'habits'
  | 'settings'

export const tab = writable<Tab>('dashboard')
