# Notify — Project Description & Plan

## What is Notify

Notify is an offline-first "daily life ecosystem" Android app (also runs in the browser) that combines money tracking, notes, calendar/reminders, habits, and a dashboard into one app. All data lives locally on the device (IndexedDB). No accounts, no cloud, no network required.

## Tech stack

- UI: Svelte 5 (runes) + TypeScript + Tailwind CSS v4
- Native shell: Capacitor 8 (Android)
- Data: Dexie (IndexedDB)
- Build: Vite 8, GitHub Actions (type-check → web build → cap sync → signed APK)
- Icons: lucide-svelte (no emojis)
- Currency: Algerian dinar (DA)

## Architecture

- src/App.svelte — tab shell with shared tab store (src/lib/nav.ts), view transition, scroll reset
- src/lib/TabBar.svelte — 5 tabs (Home, Money, Notes, Calendar, Habits) with sliding pill indicator
- src/lib/PageHeader.svelte — sticky glass header with optional back/gear/settings action
- src/lib/BottomSheet.svelte — animated sheet (slide up + backdrop fade)
- src/lib/db.ts — Dexie schema + settings helpers
- src/lib/notify.ts — Capacitor local notifications (daily check-ins + event reminders)
- src/lib/format.ts — date/currency helpers
- src/views/* — one Svelte component per tab
- Settings reachable via gear icon in every header (not a tab)

## Modules & data model

| Module   | What it does | Data |
|----------|--------------|------|
| Home     | Greeting, spend vs budget, habit ring, Next up event, top priorities (open notes), reminders strip | aggregates |
| Money    | Add/edit/delete transactions, categories (8 expense + 4 income), monthly summary, by-category breakdown, search | Transaction |
| Notes    | Inbox + daily capture, #tags, search, tag filter, done toggle, edit | Note |
| Calendar | Month grid, events, reminders, done toggle, edit | CalendarEvent |
| Habits   | Add/archive, daily toggle, 7-day strip, current + longest streak, weekly score, edit | Habit, HabitCheck |
| Settings | Budget, check-in times, reminder offset, JSON export/import, clear-all | Setting |

## Current state

- Full CRUD (add/edit/delete) for all 4 data modules
- Edit flows via bottom sheets; delete moved into edit sheets
- Minimal, no-glow UI; fast snappy transitions; reduced-motion support
- Export/import verified; settings persisted
- 0 type errors, build passes

## Known gaps (functionality)

- Habit frequency/custom schedules, unarchive view, stats beyond streaks
- Money: recurring transactions, per-category budgets, charts, accounts
- Notes: pinning, calendar view for daily notes
- Calendar: recurring events, week/agenda view
- Undo for deletes; delete confirmations beyond edit sheet
- Onboarding/empty-state guidance; i18n; tests; PWA offline caching

## Suggested plan (prioritized)

Phase 1 — Data safety (highest impact)
1. Backup/restore is done (JSON). Add Markdown export (finance/habits/daily notes) as README promises.
2. Auto-backup reminder (weekly prompt to export).
3. Import validation + merge mode (not just replace).

Phase 2 — Habits depth
4. Habit frequency (daily/weekly/custom days) + schedule.
5. Unarchive view + re-enable.
6. Stats: longest streak, completion rate, 30-day history.

Phase 3 — Money insights
7. Recurring transactions.
8. Per-category budgets with alerts.
9. Spending trends (month-over-month) + simple chart.
10. Accounts/wallets (optional).

Phase 4 — Calendar
11. Recurring events.
12. Week/agenda view.
13. Event editing already done; add reminder offset per-event.

Phase 5 — Polish
14. Onboarding for first-time users.
15. Empty states with guidance.
16. Undo for deletes (toast).
17. i18n (French/Arabic for Algeria).
18. Tests (unit + e2e).

## Immediate next steps (pick one to start)

A. Markdown export (matches README promise) — small, high value.
B. Habit frequency + stats — medium.
C. Money charts/trends — medium.
D. Onboarding + empty states — medium.
E. Undo + delete confirmations — small.

Tell me which to start and I'll implement it.
