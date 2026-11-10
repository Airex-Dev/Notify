import { writable } from 'svelte/store'
import { today as todayStr } from './format'
import { App as CapApp } from '@capacitor/app'

/**
 * Shared "today" (YYYY-MM-DD) that stays correct even if the app sits in
 * memory past midnight. Refreshes on app resume and at local midnight.
 */
export const today = writable<string>(todayStr())

function refresh() {
  today.set(todayStr())
  armMidnight()
}

function armMidnight() {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5)
  const delay = next.getTime() - now.getTime()
  setTimeout(refresh, delay)
}

// Refresh when the app comes back to the foreground.
CapApp.addListener('appStateChange', ({ isActive }) => {
  if (isActive) refresh()
}).catch(() => {})

// Initial arm.
armMidnight()
