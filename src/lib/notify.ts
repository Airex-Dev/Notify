/**
 * Local notification helpers (Capacitor).
 * Falls back to a no-op on plain web so `npm run dev` keeps working.
 */
import type { CalendarEvent } from './db'
import { fromISO } from './format'
import { getSetting } from './db'

type LocalNotificationsPlugin = typeof import('@capacitor/local-notifications').LocalNotifications

/**
 * The web implementation is a thenable proxy whose `then()` throws, so the
 * plugin must be wrapped in a plain object and never returned directly from a
 * promise (otherwise the runtime tries to await it).
 */
type PluginHolder = { p: LocalNotificationsPlugin }

let pluginPromise: Promise<PluginHolder | null> | null = null

function getPlugin(): Promise<PluginHolder | null> {
  if (!pluginPromise) {
    pluginPromise = import('@capacitor/local-notifications')
      .then((mod) => ({ p: mod.LocalNotifications }))
      .catch(() => null)
  }
  return pluginPromise
}

export async function sendTestNotification(): Promise<boolean> {
  const p = (await getPlugin())?.p
  if (!p) return false
  try {
    await p.schedule({
      notifications: [
        {
          id: 999_999,
          title: 'Notify test',
          body: 'Notifications are working.',
          schedule: { at: new Date(Date.now() + 5_000) },
          sound: 'default',
        },
      ],
    })
    return true
  } catch {
    return false
  }
}

export async function requestPermission(): Promise<boolean> {
  const p = (await getPlugin())?.p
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
  const p = (await getPlugin())?.p
  if (!p || !ev.remind) return
  try {
    await p.cancel({ notifications: [{ id: eventId(ev.id) }] })
    const offset =
      ev.minutesBefore !== undefined ? ev.minutesBefore : await getSetting<number>('reminderOffset', 10)
    const base = fromISO(ev.date)
    let when: Date
    if (ev.time) {
      const [h, m] = ev.time.split(':').map(Number)
      when = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0)
    } else {
      when = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 9, 0, 0, 0)
    }
    if (offset > 0) when = new Date(when.getTime() - offset * 60_000)
    // Don't schedule in the past
    if (when.getTime() <= Date.now() + 15_000) return
    await p.schedule({
      notifications: [
        {
          id: eventId(ev.id),
          title: ev.title,
          body: ev.time ? `At ${ev.time}` : 'Today',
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
  const p = (await getPlugin())?.p
  if (!p) return
  try {
    await p.cancel({ notifications: [{ id: eventId(id) }] })
  } catch {
    /* ignore */
  }
}

/** Daily repeating check-ins: 08:30 morning plan, 23:30 evening review. */
export async function scheduleDailyCheckIns(): Promise<void> {
  const p = (await getPlugin())?.p
  if (!p) return
  try {
    const morning = await getSetting<string>('morningTime', '08:30')
    const evening = await getSetting<string>('eveningTime', '23:30')
    const [mh, mm] = morning.split(':').map(Number)
    const [eh, em] = evening.split(':').map(Number)
    await p.cancel({ notifications: [{ id: MORNING_ID }, { id: EVENING_ID }] })
    await p.schedule({
      notifications: [
        {
          id: MORNING_ID,
          title: 'Morning check-in',
          body: 'Plan your day: sleep, budget, top 3 priorities.',
          schedule: { on: { hour: mh, minute: mm }, repeats: true },
          sound: 'default',
        },
        {
          id: EVENING_ID,
          title: 'Evening review',
          body: 'Log spend, check habits, prep for lights out.',
          schedule: { on: { hour: eh, minute: em }, repeats: true },
          sound: 'default',
        },
      ],
    })
  } catch (err) {
    console.warn('scheduleDailyCheckIns failed', err)
  }
}
