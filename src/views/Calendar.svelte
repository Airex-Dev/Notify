<script lang="ts">
  import { slide } from 'svelte/transition'
  import { db, type CalendarEvent } from '../lib/db'
  import { liveQuery } from 'dexie'
  import { addDays, fromISO, isSameMonth, monthLabel, toISO } from '../lib/format'
  import { today as todayStore } from '../lib/today'
  import { get } from 'svelte/store'
  import { cancelReminder, scheduleReminder } from '../lib/notify'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'
  import { showToast } from '../lib/toast'

  const t = $derived($todayStore)
  let cursor = $state(toISO(new Date()).slice(0, 7) + '-01') // any date in displayed month
  let selected = $state(get(todayStore))
  let adding = $state(false)
  let editingId = $state<number | null>(null)

  const monthStart = $derived(cursor.slice(0, 7) + '-01')
  const monthEnd = $derived.by(() => {
    const [y, m] = cursor.slice(0, 7).split('-').map(Number)
    const last = new Date(y, m, 0).getDate()
    return `${cursor.slice(0, 7)}-${String(last).padStart(2, '0')}`
  })

  let events = $state<CalendarEvent[]>([])
  $effect(() => {
    const ms = monthStart
    const me = monthEnd
    const sub = liveQuery(() =>
      db.events.where('date').between(ms, me, true, true).toArray(),
    ).subscribe({
      next: (v) => (events = v),
      error: (e) => console.error('dexie liveQuery error', e),
    })
    return () => sub.unsubscribe()
  })

  const dayEvents = $derived(
    (events ?? [])
      .filter((e) => e.date === selected)
      .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')),
  )

  const eventsByDay = $derived.by(() => {
    const m = new Map<string, CalendarEvent[]>()
    for (const e of events ?? []) {
      if (!m.has(e.date)) m.set(e.date, [])
      m.get(e.date)!.push(e)
    }
    return m
  })

  const grid = $derived.by(() => {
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

  $effect(() => {
    if (!adding) {
      editingId = null
      title = ''
      time = ''
      allDay = false
      remind = true
    }
  })

  async function save() {
    if (!valid) return
    const ev: CalendarEvent = {
      title: title.trim(),
      date: selected,
      time: allDay ? undefined : time || undefined,
      remind,
      createdAt: Date.now(),
    }
    if (editingId !== null) {
      await cancelReminder(editingId)
      await db.events.update(editingId, {
        title: ev.title,
        date: ev.date,
        time: ev.time,
        remind: ev.remind,
      })
      if (remind) await scheduleReminder({ ...ev, id: editingId })
    } else {
      const id = (await db.events.add(ev)) as number
      if (remind) await scheduleReminder({ ...ev, id })
    }
    title = ''
    time = ''
    allDay = false
    remind = true
    editingId = null
    adding = false
  }

  function openEdit(ev: CalendarEvent) {
    editingId = ev.id ?? null
    title = ev.title
    selected = ev.date
    allDay = !ev.time
    time = ev.time ?? ''
    remind = ev.remind
    adding = true
  }

  async function deleteEvent() {
    if (editingId !== null) {
      const ev = await db.events.get(editingId)
      await cancelReminder(editingId)
      await db.events.delete(editingId)
      editingId = null
      title = ''
      time = ''
      allDay = false
      remind = true
      adding = false
      if (ev) {
        showToast('Event deleted', {
          label: 'Undo',
          fn: async () => {
            await db.events.put(ev)
            if (ev.remind) await scheduleReminder({ ...ev, id: ev.id! })
          },
        })
      }
    }
  }

  async function toggleDone(ev: CalendarEvent) {
    if (ev.id === undefined) return
    const nowDone = !ev.done
    await db.events.update(ev.id, { done: nowDone })
    if (nowDone) await cancelReminder(ev.id)
    else if (ev.remind) await scheduleReminder({ ...ev, id: ev.id, done: false })
  }

</script>

<PageHeader title="Calendar">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => (adding = true)}>
      <AppIcon name="plus" size={15} strokeWidth={2.2} />
      Event
    </button>
  {/snippet}
</PageHeader>

<!-- month switcher -->
<div class="mb-3 flex items-center justify-between rounded-2xl border border-white/6 bg-white/[0.03] p-1">
  <button
    class="pressable grid h-9 w-9 place-items-center rounded-xl text-[#8b91a1]"
    aria-label="Previous month"
    onclick={() => shift(-1)}
  >
    <AppIcon name="chevron-left" size={18} />
  </button>
  <div class="text-[13px] font-semibold tracking-wide">{monthLabel(monthStart)}</div>
  <button
    class="pressable grid h-9 w-9 place-items-center rounded-xl text-[#8b91a1]"
    aria-label="Next month"
    onclick={() => shift(1)}
  >
    <AppIcon name="chevron-right" size={18} />
  </button>
</div>

<!-- grid -->
<div class="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[#5c6272]">
  {#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as d, i (i)}
    <div>{d}</div>
  {/each}
</div>
<div class="mb-4 grid grid-cols-7 gap-1">
  {#each grid as cell, i (i)}
    {#if cell === null}
      <div class="aspect-square"></div>
    {:else}
      {@const hasEvent = eventsByDay.has(cell)}
      {@const isToday = cell === t}
      {@const isSel = cell === selected}
      <button
        class="pressable relative grid aspect-square place-items-center rounded-xl text-[13px]
          {isSel
          ? 'bg-[#7c9cff] font-bold text-[#0b0d12]'
          : isToday
            ? 'bg-white/8 font-semibold text-[#7c9cff]'
            : isSameMonth(cell, cursor)
              ? 'text-[#c5c9d3]'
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
  <div class="text-[14px] font-semibold">
    {selected === t
      ? 'Today'
      : fromISO(selected).toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
        })}
  </div>
  <button class="pressable text-[13px] font-medium text-[#7c9cff]" onclick={() => (adding = true)}>
    + Add
  </button>
</div>

{#if dayEvents.length === 0}
  <div
    class="mt-3 flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-5 py-7 text-center"
  >
    <span class="mb-2 grid h-10 w-10 place-items-center rounded-full bg-white/5 text-[#5c6272]">
      <AppIcon name="calendar" size={18} />
    </span>
    <div class="text-[13px] text-[#5c6272]">No events for this day</div>
  </div>
{/if}

{#each dayEvents as ev (ev.id)}
  <div
    class="card mb-2 flex items-center gap-3 px-3.5 py-3 transition-opacity duration-300 {ev.done
      ? 'opacity-50'
      : ''}"
  >
    <button
      class="pressable grid h-6 w-6 shrink-0 place-items-center rounded-full border {ev.done
        ? 'border-[#7fe0a7] bg-[#7fe0a7]/20 text-[#7fe0a7]'
        : 'border-white/20 text-transparent'}"
      onclick={() => toggleDone(ev)}
      aria-label="Toggle done"
    >
      <AppIcon name="check" size={13} strokeWidth={2.6} />
    </button>
    <button class="min-w-0 flex-1 text-left" onclick={() => openEdit(ev)}>
      <div class="truncate text-[14px] font-medium {ev.done ? 'line-through' : ''}">{ev.title}</div>
      <div class="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8b91a1]">
        <span>{ev.time ?? 'All day'}</span>
        {#if ev.remind}
          <AppIcon name="bell" size={11} />
        {/if}
      </div>
    </button>
    <AppIcon name="chevron-right" size={14} class="shrink-0 text-[#3d414b]" />
  </div>
{/each}

<BottomSheet bind:open={adding} title={editingId !== null ? 'Edit event' : 'New event'}>
  <input class={input} placeholder="What's happening?" bind:value={title} />
  <input class="{input} mt-3" type="date" bind:value={selected} />

  <div class="mt-4 flex items-center justify-between text-[14px]">
    <span>All day</span>
    <button
      type="button"
      role="switch"
      aria-checked={allDay}
      aria-label="All day"
      class="relative h-6 w-11 rounded-full transition-colors duration-300 {allDay
        ? 'bg-[#7c9cff]'
        : 'bg-white/10'}"
      onclick={() => (allDay = !allDay)}
    >
      <span
        class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] {allDay
          ? 'translate-x-5'
          : ''}"
      ></span>
    </button>
  </div>

  {#if !allDay}
    <div transition:slide={{ duration: 220 }}>
      <input class="{input} mt-3" type="time" bind:value={time} />
    </div>
  {/if}

  <div class="mt-4 flex items-center justify-between text-[14px]">
    <span class="inline-flex items-center gap-2">
      <AppIcon name="bell" size={15} class="text-[#8b91a1]" />
      Remind me
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={remind}
      aria-label="Remind me"
      class="relative h-6 w-11 rounded-full transition-colors duration-300 {remind
        ? 'bg-[#7c9cff]'
        : 'bg-white/10'}"
      onclick={() => (remind = !remind)}
    >
      <span
        class="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] {remind
          ? 'translate-x-5'
          : ''}"
      ></span>
    </button>
  </div>

  {#if editingId !== null}
    <button
      class="pressable mt-3 w-full rounded-2xl border border-[#ff8f8f]/30 bg-[#ff8f8f]/10 py-3 text-[14px] font-medium text-[#ff8f8f]"
      onclick={deleteEvent}
    >
      Delete event
    </button>
  {/if}
  <button class="{btn.primary} mt-3" class:opacity-40={!valid} disabled={!valid} onclick={save}>
    Save event
  </button>
</BottomSheet>
