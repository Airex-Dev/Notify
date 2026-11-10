<script lang="ts">
  import { db, getSetting, setSetting } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { addDays, fromISO, money } from '../lib/format'
  import { today as todayStore } from '../lib/today'
  import { tab } from '../lib/nav'
  import { liveQuery } from 'dexie'
  import type { CalendarEvent } from '../lib/db'
  import PageHeader from '../lib/PageHeader.svelte'
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'

  const t = $derived($todayStore)
  let morningTime = $state('08:30')
  let eveningTime = $state('23:30')
  $effect(() => {
    getSetting<string>('morningTime', '08:30').then((v) => (morningTime = v))
    getSetting<string>('eveningTime', '23:30').then((v) => (eveningTime = v))
  })

  const txs = fromDexie(() => db.transactions.where('date').equals(t).toArray())
  const habits = fromDexie(() => db.habits.toArray().then((a) => a.filter((h) => !h.archived)))
  const checks = fromDexie(() => db.habitChecks.where('date').equals(t).toArray())
  const notes = fromDexie(() => db.notes.toArray())
  let nextEvent = $state<CalendarEvent | undefined>(undefined)
  $effect(() => {
    const todayStr = t
    const sub = liveQuery(() =>
      db.events.where('date').aboveOrEqual(todayStr).toArray(),
    ).subscribe({
      next: (v) => {
        const upcoming = (v ?? [])
          .filter((e) => !e.done && e.date >= todayStr)
          .sort((a, b) => {
            if (a.date !== b.date) return a.date.localeCompare(b.date)
            return (a.time ?? '99:99').localeCompare(b.time ?? '99:99')
          })
        nextEvent = upcoming[0]
      },
      error: (e) => console.error('dexie liveQuery error', e),
    })
    return () => sub.unsubscribe()
  })

  const spent = $derived(
    ($txs ?? [])
      .filter((x) => x.type === 'expense')
      .reduce((s, x) => s + x.amount, 0),
  )

  let dailyBudget = $state(0)
  let editingBudget = $state(false)
  let budgetDraft = $state('')

  $effect(() => {
    getSetting<number>('dailyBudget', 0).then((v) => {
      dailyBudget = v
      budgetDraft = String(v || '')
    })
  })

  async function saveBudget() {
    const v = Number(budgetDraft)
    if (!Number.isNaN(v) && v >= 0) {
      dailyBudget = v
      await setSetting('dailyBudget', v)
    }
    editingBudget = false
  }

  const budgetPct = $derived(dailyBudget > 0 ? Math.min(100, (spent / dailyBudget) * 100) : 0)
  const over = $derived(dailyBudget > 0 && spent > dailyBudget)

  const habitTotal = $derived(($habits ?? []).length)
  const habitDone = $derived(
    ($habits ?? []).filter((h) =>
      ($checks ?? []).some((c) => c.habitId === h.id && c.date === t),
    ).length,
  )
  const habitPct = $derived(habitTotal > 0 ? habitDone / habitTotal : 0)

  const priorities = $derived(
    ($notes ?? [])
      .filter((n) => !n.done && (n.kind === 'inbox' || (n.kind === 'daily' && n.date === t)))
      .sort((a, b) => a.createdAt - b.createdAt)
      .slice(0, 3),
  )

  async function togglePriority(id?: number, done?: boolean) {
    if (id === undefined) return
    await db.notes.update(id, { done: !done, updatedAt: Date.now() })
  }

  function goToHabits() {
    tab.set('habits')
  }

  function goToCalendar() {
    tab.set('calendar')
  }

  const nextLabel = $derived.by(() => {
    const e = nextEvent
    if (!e) return ''
    if (e.date === t) return 'Today'
    if (e.date === addDays(t, 1)) return 'Tomorrow'
    return fromISO(e.date).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    })
  })

  const greeting = $derived.by(() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })

  const dateLine = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
</script>

<PageHeader title="Notify" />

<!-- greeting -->
<div class="mb-5">
  <div class="text-[28px] font-semibold leading-tight tracking-[-0.03em]">{greeting}</div>
  <div class="mt-1 text-[13px] text-[#8b91a1]">{dateLine}</div>
</div>

<!-- reminders strip -->
<div class="mb-4 flex items-center gap-4 px-1 text-[12px] text-[#8b91a1]">
  <span class="inline-flex items-center gap-1.5">
    <AppIcon name="bell" size={13} class="text-[#7c9cff]" />
    Check-ins
  </span>
  <span class="inline-flex items-center gap-1.5">
    <AppIcon name="sun" size={13} class="text-[#ffb86b]" />
    {morningTime}
  </span>
  <span class="inline-flex items-center gap-1.5">
    <AppIcon name="moon" size={13} class="text-[#b7a6ff]" />
    {eveningTime}
  </span>
</div>

<!-- money today -->
<div class="card mb-3 p-4">
  <div class="flex items-start justify-between gap-3">
    <div class="min-w-0">
      <div class="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">
        Today's spend
      </div>
      <div
        class="mt-1.5 text-[30px] font-semibold leading-none tracking-[-0.02em] tabular-nums {over
          ? 'text-[#ff8f8f]'
          : ''}"
      >
        {money(spent)}
      </div>
      {#if dailyBudget > 0}
        <div class="mt-1.5 text-[12px] {over ? 'text-[#ff8f8f]' : 'text-[#8b91a1]'}">
          {over
            ? `${money(spent - dailyBudget)} over budget`
            : `${money(dailyBudget - spent)} left today`}
        </div>
      {:else}
        <div class="mt-1.5 text-[12px] text-[#8b91a1]">Set a daily budget to track the day</div>
      {/if}
    </div>
    <button
      class="pressable inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[12px] font-medium text-[#b7bcc8]"
      onclick={() => {
        budgetDraft = String(dailyBudget || '')
        editingBudget = !editingBudget
      }}
    >
      <AppIcon name="pen-line" size={13} />
      {dailyBudget > 0 ? 'Edit' : 'Budget'}
    </button>
  </div>

  {#if dailyBudget > 0}
    <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/6">
      <div
        class="grow-x h-full rounded-full {over ? 'bg-[#ff8f8f]' : 'bg-[#7fe0a7]'}"
        style="width: {budgetPct}%; --delay: 0ms"
      ></div>
    </div>
    <div class="mt-2 flex justify-between text-[11px] tabular-nums text-[#5c6272]">
      <span>{money(spent)} spent</span>
      <span>{Math.round(budgetPct)}%</span>
    </div>
  {/if}

  {#if editingBudget}
    <div class="mt-3 flex gap-2">
      <input
        class={input}
        type="number"
        inputmode="decimal"
        bind:value={budgetDraft}
        placeholder="Daily budget"
      />
      <button
        class="pressable shrink-0 rounded-2xl bg-[#7c9cff] px-4 text-sm font-semibold text-[#0b0d12]"
        onclick={saveBudget}
      >
        Save
      </button>
    </div>
  {/if}
</div>

<!-- habits today -->
<button
  class="card pressable mb-3 flex w-full items-center gap-3.5 p-4 text-left"
  onclick={goToHabits}
>
  <div class="relative h-12 w-12 shrink-0">
    <svg viewBox="0 0 48 48" class="h-12 w-12 -rotate-90">
      <circle cx="24" cy="24" r="19" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="4"
      ></circle>
      <circle
        cx="24"
        cy="24"
        r="19"
        fill="none"
        stroke="#7c9cff"
        stroke-width="4"
        stroke-linecap="round"
        stroke-dasharray="119.4"
        stroke-dashoffset={119.4 * (1 - habitPct)}
        class="transition-[stroke-dashoffset] duration-700 ease-out"
      ></circle>
    </svg>
    <span class="absolute inset-0 grid place-items-center text-[11px] font-semibold tabular-nums">
      {habitDone}/{habitTotal}
    </span>
  </div>
  <div class="min-w-0 flex-1">
    <div class="text-[14px] font-medium">Habits today</div>
    <div class="mt-0.5 text-[12px] text-[#8b91a1]">
      {habitTotal === 0
        ? 'Add your first habit'
        : habitDone === habitTotal
          ? 'All done — nice work'
          : `${habitTotal - habitDone} left to check off`}
    </div>
  </div>
  <AppIcon name="chevron-right" size={18} class="shrink-0 text-[#5c6272]" />
</button>

<!-- next up -->
<button
  class="card pressable mb-3 flex w-full items-center gap-3.5 p-4 text-left"
  onclick={goToCalendar}
>
  <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-[#b7bcc8]">
    <AppIcon name="calendar" size={18} />
  </span>
  <div class="min-w-0 flex-1">
    <div class="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">Next up</div>
    {#if nextEvent}
      <div class="truncate text-[14px] font-medium">{nextEvent.title}</div>
      <div class="text-[12px] text-[#8b91a1]">{nextLabel} · {nextEvent.time ?? 'All day'}</div>
    {:else}
      <div class="text-[13px] text-[#5c6272]">Nothing scheduled</div>
    {/if}
  </div>
  <AppIcon name="chevron-right" size={18} class="shrink-0 text-[#5c6272]" />
</button>

<!-- priorities -->
<div class="card p-4">
  <div class="mb-3 flex items-center justify-between">
    <div class="text-[13px] font-semibold">Top priorities</div>
    <span class="text-[11px] tabular-nums text-[#5c6272]">{priorities.length}/3</span>
  </div>
  {#if priorities.length === 0}
    <div class="text-[13px] leading-relaxed text-[#5c6272]">
      Nothing pending. Capture a task in <span class="text-[#7c9cff]">Notes</span>.
    </div>
  {:else}
    <div class="space-y-2.5">
      {#each priorities as p (p.id)}
        <div class="flex items-start gap-3">
          <button
            class="pressable mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] {p.done
              ? 'border-[#7fe0a7] bg-[#7fe0a7]/20 text-[#7fe0a7]'
              : 'border-white/20 text-transparent'}"
            onclick={() => togglePriority(p.id, p.done)}
            aria-label="Toggle done"
          >
            <AppIcon name="check" size={12} strokeWidth={2.4} />
          </button>
          <span
            class="text-[14px] leading-snug transition-opacity {p.done
              ? 'line-through opacity-50'
              : ''}">{p.text}</span
          >
        </div>
      {/each}
    </div>
  {/if}
</div>
