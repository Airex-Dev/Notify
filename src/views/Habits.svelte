<script lang="ts">
  import { db, type Habit } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { addDays, today } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'
  import { showToast } from '../lib/toast'

  const habits = fromDexie(() => db.habits.toArray().then((all) => all.filter((h) => !h.archived)))
  const allChecks = fromDexie(() => db.habitChecks.toArray())

  const t = today()
  const last7 = $derived(Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)))

  const todaySet = $derived(
    new Set(($allChecks ?? []).filter((c) => c.date === t).map((c) => c.habitId)),
  )

  function streak(habitId: number): number {
    const dates = new Set(
      ($allChecks ?? []).filter((c) => c.habitId === habitId).map((c) => c.date),
    )
    let n = 0
    let day = t
    if (!dates.has(day)) day = addDays(day, -1) // grace: today unchecked doesn't break yet
    while (dates.has(day)) {
      n++
      day = addDays(day, -1)
    }
    return n
  }

  function longestStreak(habitId: number): number {
    const dates = [...new Set(($allChecks ?? []).filter((c) => c.habitId === habitId).map((c) => c.date))].sort()
    let best = 0
    let cur = 0
    let prev: string | null = null
    for (const d of dates) {
      if (prev && addDays(prev, 1) === d) cur++
      else cur = 1
      if (cur > best) best = cur
      prev = d
    }
    return best
  }

  function weekScore(habitId: number): number {
    const dates = new Set(
      ($allChecks ?? []).filter((c) => c.habitId === habitId).map((c) => c.date),
    )
    return last7.filter((d) => dates.has(d)).length
  }

  async function toggle(habit: Habit) {
    const id = habit.id!
    const existing = ($allChecks ?? []).find((c) => c.habitId === id && c.date === t)
    if (existing) await db.habitChecks.delete(existing.id!)
    else await db.habitChecks.add({ habitId: id, date: t })
  }

  const icons = [
    'footprints',
    'dumbbell',
    'book-open',
    'droplets',
    'moon',
    'salad',
    'headphones',
    'pen-line',
    'sparkles',
    'heart',
  ]

  let adding = $state(false)
  let name = $state('')

  let editOpen = $state(false)
  let editingId = $state<number | null>(null)
  let editName = $state('')
  let editIcon = $state(icons[0])
  let icon = $state(icons[0])

  async function save() {
    if (!name.trim()) return
    await db.habits.add({ name: name.trim(), icon, createdAt: Date.now() })
    name = ''
    icon = icons[0]
    adding = false
  }

  async function archive(habit: Habit) {
    if (habit.id !== undefined) await db.habits.update(habit.id, { archived: true })
  }

  function openEdit(habit: Habit) {
    editingId = habit.id ?? null
    editName = habit.name
    editIcon = habit.icon
    editOpen = true
  }

  async function saveEdit() {
    if (editingId === null || !editName.trim()) return
    await db.habits.update(editingId, { name: editName.trim(), icon: editIcon })
    editOpen = false
  }

  async function archiveHabit() {
    if (editingId !== null) {
      await db.habits.update(editingId, { archived: true })
      editOpen = false
      const id = editingId
      showToast('Habit archived', {
        label: 'Undo',
        fn: async () => {
          await db.habits.update(id, { archived: false })
        },
      })
    }
  }

  $effect(() => {
    if (!editOpen) {
      editingId = null
      editName = ''
      editIcon = icons[0]
    }
  })
</script>

<PageHeader title="Habits">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => (adding = true)}>
      <AppIcon name="plus" size={15} strokeWidth={2.2} />
      New
    </button>
  {/snippet}
</PageHeader>

{#if ($habits ?? []).length === 0}
  <div class="mt-10 flex flex-col items-center text-center">
    <span class="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/5 text-[#5c6272]">
      <AppIcon name="check-circle" size={22} />
    </span>
    <div class="text-[13px] leading-relaxed text-[#5c6272]">
      No habits yet.<br />Add one small daily habit to start a streak.
    </div>
  </div>
{/if}

{#each $habits ?? [] as habit (habit.id)}
  {@const checked = todaySet.has(habit.id!)}
  {@const sc = streak(habit.id!)}
  {@const week = weekScore(habit.id!)}
  <div class="card mb-3 p-4">
    <div class="flex items-center gap-3">
      <button
        class="pressable relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border
          {checked
          ? 'border-[#7c9cff]/40 bg-[#7c9cff]/15 text-[#7c9cff]'
          : 'border-white/10 bg-white/5 text-[#8b91a1]'}"
        onclick={() => toggle(habit)}
        aria-label="Toggle {habit.name}"
      >
        <AppIcon name={habit.icon} size={22} />
        {#if checked}
          <span
            class="pop absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-[#7fe0a7] text-[#0b0d12]"
          >
            <AppIcon name="check" size={11} strokeWidth={3} />
          </span>
        {/if}
      </button>
      <button class="min-w-0 flex-1 text-left" onclick={() => openEdit(habit)}>
        <div class="truncate text-[14px] font-semibold {checked ? 'text-[#e8eaf0]' : 'text-[#b7bcc8]'}">
          {habit.name}
        </div>
        <div class="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#8b91a1]">
          {#if sc > 0}
            <AppIcon name="flame" size={12} class="text-[#ffb86b]" />
            <span>{sc}d streak</span>
            {#if longestStreak(habit.id!) > sc}
              <span class="text-[#3d414b]">· best {longestStreak(habit.id!)}d</span>
            {/if}
            <span class="text-[#3d414b]">·</span>
          {/if}
          <span>{week}/7 this week</span>
        </div>
      </button>
    </div>

    <!-- last 7 days -->
    <div class="mt-3.5 flex items-center justify-between px-0.5">
      <span class="text-[11px] font-medium text-[#8b91a1]">This week</span>
      <span class="text-[11px] tabular-nums text-[#5c6272]">{week}/7</span>
    </div>
    <div class="mt-2 flex gap-1.5">
      {#each last7 as d (d)}
        {@const done = ($allChecks ?? []).some((c) => c.habitId === habit.id && c.date === d)}
        {@const isToday = d === t}
        <div class="flex flex-1 flex-col items-center gap-1">
          <div
            class="h-6 w-full rounded-md transition-colors {done
              ? 'bg-[#7fe0a7]/70'
              : 'bg-white/5'} {isToday ? 'ring-1 ring-inset ring-[#7c9cff]/60' : ''}"
            title={d}
          ></div>
          <span class="text-[9px] font-medium {isToday ? 'text-[#7c9cff]' : 'text-[#5c6272]'}">
            {new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}
          </span>
        </div>
      {/each}
    </div>
  </div>
{/each}

<BottomSheet bind:open={editOpen} title="Edit habit">
  <div class="mb-4 flex flex-wrap gap-2">
    {#each icons as i (i)}
      <button
        class="pressable grid h-10 w-10 place-items-center rounded-xl {editIcon === i
          ? 'bg-[#7c9cff]/20 text-[#7c9cff] ring-1 ring-[#7c9cff]'
          : 'bg-white/5 text-[#8b91a1]'}"
        onclick={() => (editIcon = i)}
        aria-label={i}
      >
        <AppIcon name={i} size={19} />
      </button>
    {/each}
  </div>
  <input class={input} placeholder="Habit name" bind:value={editName} />
  <button class="{btn.primary} mt-4" class:opacity-40={!editName.trim()} disabled={!editName.trim()} onclick={saveEdit}>
    Save
  </button>
  <button
    class="pressable mt-2 w-full rounded-2xl border border-[#ff8f8f]/30 bg-[#ff8f8f]/10 py-3 text-[14px] font-medium text-[#ff8f8f]"
    onclick={archiveHabit}
  >
    Archive habit
  </button>
</BottomSheet>

<BottomSheet bind:open={adding} title="New habit">
  <div class="mb-4 flex flex-wrap gap-2">
    {#each icons as i (i)}
      <button
        class="pressable grid h-10 w-10 place-items-center rounded-xl {icon === i
          ? 'bg-[#7c9cff]/20 text-[#7c9cff] ring-1 ring-[#7c9cff]'
          : 'bg-white/5 text-[#8b91a1]'}"
        onclick={() => (icon = i)}
        aria-label={i}
      >
        <AppIcon name={i} size={19} />
      </button>
    {/each}
  </div>
  <input class={input} placeholder="e.g. Meditate 10 min" bind:value={name} />
  <button class="{btn.primary} mt-4" class:opacity-40={!name.trim()} disabled={!name.trim()} onclick={save}>
    Add habit
  </button>
</BottomSheet>
