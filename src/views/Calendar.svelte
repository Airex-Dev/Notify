<script lang="ts">
  import { db, type CalendarEvent } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { addDays, fromISO, isSameMonth, monthLabel, today, toISO } from '../lib/format'
  import { cancelReminder, scheduleReminder } from '../lib/notify'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import { btn, input } from '../lib/ui'

  const t = today()
  let cursor = $state(toISO(new Date()).slice(0, 7) + '-01') // any date in displayed month
  let selected = $state(t)
  let adding = $state(false)

  const monthStart = $derived(cursor.slice(0, 7) + '-01')
  const monthEnd = $derived(addDays(monthStart, 32).slice(0, 7) + '-31')

  const events = fromDexie(() =>
    db.events.where('date').between(monthStart, monthEnd, true, true).toArray(),
  )

  const dayEvents = $derived(
    ($events ?? [])
      .filter((e) => e.date === selected)
      .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')),
  )

  const eventsByDay = $derived(() => {
    const m = new Map<string, CalendarEvent[]>()
    for (const e of $events ?? []) {
      if (!m.has(e.date)) m.set(e.date, [])
      m.get(e.date)!.push(e)
    }
    return m
  })

  const grid = $derived(() => {
    const first = fromISO(monthStart)
    const lead = (first.getDay() + 6) % 7 // Monday-first
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const cells: (string | null)[] = Array(lead).fill(null)
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        toISO(new Date(first.getFullYear(), first.getMonth(), d)),
      )
    }
    while (cells.length % 7 !== 0) cells.push(null)
    return cells
  })

  function shift(delta: number) {
    const d = fromISO(cursor)
    d.setMonth(d.getMonth() + delta)
    cursor = toISO(d)
  }

  /* ---- add event ---- */
  let title = $state('')
  let time = $state('')
  let allDay = $state(false)
  let remind = $state(true)

  const valid = $derived(title.trim().length > 0)

  async function save() {
    if (!valid) return
    const ev: CalendarEvent = {
      title: title.trim(),
      date: selected,
      time: allDay ? undefined : time || undefined,
      remind,
      createdAt: Date.now(),
    }
    const id = (await db.events.add(ev)) as number
    if (remind) await scheduleReminder({ ...ev, id })
    title = ''
    time = ''
    allDay = false
    remind = true
    adding = false
  }

  async function toggleDone(ev: CalendarEvent) {
    if (ev.id === undefined) return
    await db.events.update(ev.id, { done: !ev.done })
  }

  async function remove(ev: CalendarEvent) {
    if (ev.id === undefined) return
    await cancelReminder(ev.id)
    await db.events.delete(ev.id)
  }
</script>

<PageHeader title="Calendar">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => (adding = true)}>+ Event</button>
  {/snippet}
</PageHeader>

<div class="mb-3 flex items-center justify-between">
  <button class={btn.ghost} onclick={() => shift(-1)}>‹</button>
  <div class="text-sm font-semibold text-[#b7bcc8]">{monthLabel(monthStart)}</div>
  <button class={btn.ghost} onclick={() => shift(1)}>›</button>
</div>

<!-- grid -->
<div class="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#5c616e]">
  {#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as d, i (i)}
    <div>{d}</div>
  {/each}
</div>
<div class="mb-4 grid grid-cols-7 gap-1">
  {#each grid() as cell, i (i)}
    {#if cell === null}
      <div class="aspect-square"></div>
    {:else}
      {@const hasEvent = eventsByDay().has(cell)}
      {@const isToday = cell === t}
      {@const isSel = cell === selected}
      <button
        class="relative grid aspect-square place-items-center rounded-xl text-[13px] transition
          {isSel
          ? 'bg-[#7c9cff] font-bold text-[#0f1115]'
          : isToday
            ? 'bg-white/8 font-semibold text-[#7c9cff]'
            : isSameMonth(cell, cursor)
              ? 'text-[#c5c9d3] active:bg-white/5'
              : 'text-[#3d414b]'}"
        onclick={() => (selected = cell)}
      >
        {Number(cell.slice(8))}
        {#if hasEvent && !isSel}
          <span class="absolute bottom-1 h-1 w-1 rounded-full bg-[#7c9cff]"></span>
        {/if}
      </button>
    {/if}
  {/each}
</div>

<!-- selected day -->
<div class="mb-2 flex items-center justify-between px-1">
  <div class="text-sm font-semibold">
    {selected === t
      ? 'Today'
      : fromISO(selected).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
  </div>
  <button class="text-sm text-[#7c9cff]" onclick={() => (adding = true)}>+ Add</button>
</div>

{#if dayEvents.length === 0}
  <div class="mt-4 rounded-2xl border border-dashed border-white/10 p-5 text-center text-sm text-[#5c616e]">
    No events for this day
  </div>
{/if}

{#each dayEvents as ev (ev.id)}
  <div class="mb-2 flex items-center gap-3 rounded-2xl border border-white/8 bg-[#171a21] px-3 py-3 {ev.done ? 'opacity-50' : ''}">
    <button
      class="grid h-6 w-6 shrink-0 place-items-center rounded-md border text-[13px] transition {ev.done
        ? 'border-[#7fe0a7] bg-[#7fe0a7]/25 text-[#7fe0a7]'
        : 'border-white/20'}"
      onclick={() => toggleDone(ev)}
      aria-label="Toggle done"
    >
      {ev.done ? '✓' : ''}
    </button>
    <div class="min-w-0 flex-1">
      <div class="truncate text-[14px] font-medium {ev.done ? 'line-through' : ''}">{ev.title}</div>
      <div class="text-[11px] text-[#8a8f9c]">
        {ev.time ?? 'All day'}{ev.remind ? ' · 🔔' : ''}
      </div>
    </div>
    <button class="px-1 text-[#5c616e] active:text-red-400" aria-label="Delete event" onclick={() => remove(ev)}>✕</button>
  </div>
{/each}

<BottomSheet bind:open={adding} title="New event">
  <input class={input} placeholder="What's happening?" bind:value={title} />
  <input class="{input} mt-3" type="date" bind:value={selected} />

  <label class="mt-3 flex items-center justify-between text-sm">
    <span>All day</span>
    <input type="checkbox" bind:checked={allDay} class="h-5 w-5 accent-[#7c9cff]" />
  </label>

  {#if !allDay}
    <input class="{input} mt-3" type="time" bind:value={time} />
  {/if}

  <label class="mt-3 flex items-center justify-between text-sm">
    <span>🔔 Remind me</span>
    <input type="checkbox" bind:checked={remind} class="h-5 w-5 accent-[#7c9cff]" />
  </label>

  <button class="{btn.primary} mt-4" class:opacity-40={!valid} disabled={!valid} onclick={save}>Save event</button>
</BottomSheet>
