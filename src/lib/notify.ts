/**
 * Local notification helpers (Capacitor).
 * Falls back to a no-op on plain web so `npm run dev` keeps working.
 */
import type { CalendarEvent } from './db'
import { fromISO } from './format'

type LocalNotificationsPlugin = typeof import('@capacitor/local-notifications').LocalNotifications

let plugin: LocalNotificationsPlugin | null = null

async function getPlugin(): Promise<LocalNotificationsPlugin | null> {
  if (plugin) return plugin
  try {
    const mod = await import('@capacitor/local-notifications')
    plugin = mod.LocalNotifications
    return plugin
  } catch {
    return null
  }
}

export async function requestPermission(): Promise<boolean> {
  const p = await getPlugin()
  if (!p) return false
  try {
    const res = await p.requestPermissions()
    return res.display === 'granted' || res.display === 'prompt'
  } catch {
    return false
  }
}

/** Stable notification id for an event reminder. */
const eventId = (id: number) => 100_000 + id
/** Fixed ids for the daily check-in reminders. */
const MORNING_ID = 1
const EVENING_ID = 2

export async function scheduleReminder(ev: CalendarEvent & { id: number }): Promise<void> {
  const p = await getPlugin()
  if (!p || !ev.remind) return
  try {
    await p.cancel({ notifications: [{ id: eventId(ev.id) }] })
    const base = fromISO(ev.date)
    let when: Date
    if (ev.time) {
      const [h, m] = ev.time.split(':').map(Number)
      when = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0)
    } else {
      when = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 9, 0, 0, 0)
    }
    // Don't schedule in the past
    if (when.getTime() <= Date.now() + 15_000) return
    await p.schedule({
      notifications: [
        {
          id: eventId(ev.id),
          title: '📅 ' + ev.title,
          body: ev.time ? `Today at ${ev.time}` : 'Today',
          schedule: { at: when },
          sound: 'default',
        },
      ],
    })
  } catch (err) {
    console.warn('scheduleReminder failed', err)
  }
}

export async function cancelReminder(id: number): Promise<void> {
  const p = await getPlugin()
  if (!p) return
  try {
    await p.cancel({ notifications: [{ id: eventId(id) }] })
  } catch {
    /* ignore */
  }
}

/** Daily repeating check-ins: 08:30 morning plan, 23:30 evening review. */
export async function scheduleDailyCheckIns(): Promise<void> {
  const p = await getPlugin()
  if (!p) return
  try {
    await p.cancel({ notifications: [{ id: MORNING_ID }, { id: EVENING_ID }] })
    await p.schedule({
      notifications: [
        {
          id: MORNING_ID,
          title: '☀️ Morning check-in',
          body: 'Plan your day: sleep, budget, top 3 priorities.',
          schedule: { on: { hour: 8, minute: 30 }, repeats: true },
          sound: 'default',
        },
        {
          id: EVENING_ID,
          title: '🌙 Evening review',
          body: 'Log spend, check habits, prep for 23:30 lights out.',
          schedule: { on: { hour: 23, minute: 30 }, repeats: true },
          sound: 'default',
        },
      ],
    })
  } catch (err) {
    console.warn('scheduleDailyCheckIns failed', err)
  }
}
