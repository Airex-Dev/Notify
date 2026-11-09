<script lang="ts">
  import { db, type Habit } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { addDays, today } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import { btn, input } from '../lib/ui'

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

  let adding = $state(false)
  let name = $state('')
  const icons = ['🏃', '🧘', '📚', '💧', '🛏️', '🥗', '🎧', '✍️', '🧹', '💪']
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
</script>

<PageHeader title="Habits">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => (adding = true)}>+ New</button>
  {/snippet}
</PageHeader>

{#if ($habits ?? []).length === 0}
  <div class="mt-10 text-center text-sm text-[#5c616e]">
    No habits yet.<br />Add one small daily habit to start a streak.
  </div>
{/if}

{#each $habits ?? [] as habit (habit.id)}
  {@const checked = todaySet.has(habit.id!)}
  {@const sc = streak(habit.id!)}
  {@const week = weekScore(habit.id!)}
  <div class="mb-3 rounded-2xl border border-white/8 bg-[#171a21] p-4">
    <div class="flex items-center gap-3">
      <button
        class="grid h-11 w-11 shrink-0 place-items-center rounded-full border text-xl transition-all
          {checked
          ? 'border-[#7fe0a7] bg-[#7fe0a7]/20'
          : 'border-white/15 bg-white/5 grayscale opacity-60'}"
        onclick={() => toggle(habit)}
        aria-label="Toggle {habit.name}"
      >
        {habit.icon}
      </button>
      <div class="min-w-0 flex-1">
        <div class="truncate font-semibold {checked ? 'text-[#e7e9ee]' : 'text-[#b7bcc8]'}">
          {habit.name}
        </div>
        <div class="text-[12px] text-[#8a8f9c]">
          {#if sc > 0}
            🔥 {sc}-day streak ·
          {/if}
          {week}/7 this week
        </div>
      </div>
      <button class="px-1 text-[#5c616e] active:text-red-400" aria-label="Archive habit" onclick={() => archive(habit)}
        >✕</button
      >
    </div>

    <!-- last 7 days -->
    <div class="mt-3 flex justify-between gap-1">
      {#each last7 as d (d)}
        {@const done = ($allChecks ?? []).some((c) => c.habitId === habit.id && c.date === d)}
        <div class="flex flex-1 flex-col items-center gap-1">
          <div
            class="h-6 w-full rounded-md {done ? 'bg-[#7fe0a7]/70' : 'bg-white/6'}"
            title={d}
          ></div>
          <span class="text-[9px] text-[#5c616e]">
            {new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}
          </span>
        </div>
      {/each}
    </div>
  </div>
{/each}

<BottomSheet bind:open={adding} title="New habit">
  <div class="mb-3 flex flex-wrap gap-2">
    {#each icons as i (i)}
      <button
        class="grid h-10 w-10 place-items-center rounded-full text-lg transition {icon === i
          ? 'bg-[#7c9cff]/20 ring-1 ring-[#7c9cff]'
          : 'bg-white/5'}"
        onclick={() => (icon = i)}>{i}</button
      >
    {/each}
  </div>
  <input class={input} placeholder="e.g. Meditate 10 min" bind:value={name} />
  <button class="{btn.primary} mt-4" class:opacity-40={!name.trim()} disabled={!name.trim()} onclick={save}>
    Add habit
  </button>
</BottomSheet>
