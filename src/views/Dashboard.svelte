<script lang="ts">
  import { db, getSetting, setSetting } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import { money, today } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import { input } from '../lib/ui'

  const t = today()

  const txs = fromDexie(() => db.transactions.where('date').equals(t).toArray())
  const habits = fromDexie(() => db.habits.toArray().then((a) => a.filter((h) => !h.archived)))
  const checks = fromDexie(() => db.habitChecks.where('date').equals(t).toArray())
  const notes = fromDexie(() => db.notes.toArray())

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

<div class="mb-1 text-[15px] text-[#b7bcc8]">{greeting} 👋</div>
<div class="mb-5 text-sm text-[#8a8f9c]">{dateLine}</div>

<!-- check-ins -->
<div class="mb-4 grid grid-cols-2 gap-2">
  <div class="rounded-2xl border border-white/8 bg-[#171a21] p-3">
    <div class="text-[11px] uppercase tracking-wide text-[#8a8f9c]">Morning plan</div>
    <div class="mt-0.5 text-lg font-bold">☀️ 08:30</div>
  </div>
  <div class="rounded-2xl border border-white/8 bg-[#171a21] p-3">
    <div class="text-[11px] uppercase tracking-wide text-[#8a8f9c]">Evening review</div>
    <div class="mt-0.5 text-lg font-bold">🌙 23:30</div>
  </div>
</div>

<!-- money today -->
<div class="mb-4 rounded-2xl border border-white/8 bg-[#171a21] p-4">
  <div class="flex items-center justify-between">
    <span class="text-sm font-semibold text-[#b7bcc8]">Today's spend</span>
    <button
      class="text-[12px] text-[#7c9cff]"
      onclick={() => {
        budgetDraft = String(dailyBudget || '')
        editingBudget = true
      }}
    >
      {dailyBudget > 0 ? `budget ${money(dailyBudget)} ✎` : 'set budget'}
    </button>
  </div>
  <div class="mt-2 flex items-baseline gap-2">
    <span class="text-2xl font-bold {over ? 'text-[#ff8f8f]' : ''}">{money(spent)}</span>
    {#if dailyBudget > 0}
      <span class="text-sm text-[#8a8f9c]">/ {money(dailyBudget)}</span>
    {/if}
  </div>
  {#if dailyBudget > 0}
    <div class="mt-2 h-2 overflow-hidden rounded-full bg-white/6">
      <div
        class="h-full rounded-full transition-all {over ? 'bg-[#ff8f8f]' : 'bg-[#7fe0a7]'}"
        style="width: {budgetPct}%"
      ></div>
    </div>
    <div class="mt-1.5 text-[12px] {over ? 'text-[#ff8f8f]' : 'text-[#8a8f9c]'}">
      {over ? `${money(spent - dailyBudget)} over budget` : `${money(dailyBudget - spent)} left today`}
    </div>
  {/if}
  {#if editingBudget}
    <div class="mt-3 flex gap-2">
      <input class={input} type="number" inputmode="decimal" bind:value={budgetDraft} placeholder="Daily budget" />
      <button class="shrink-0 rounded-xl bg-[#7c9cff] px-4 text-sm font-semibold text-[#0f1115]" onclick={saveBudget}>
        Save
      </button>
    </div>
  {/if}
</div>

<!-- habits today -->
<a
  href="#habits"
  class="mb-4 flex items-center gap-3 rounded-2xl border border-white/8 bg-[#171a21] p-4"
  onclick={(e) => {
    e.preventDefault()
    document.querySelector<HTMLButtonElement>('nav button:nth-child(5)')?.click()
  }}
>
  <span class="text-xl">✅</span>
  <div class="flex-1">
    <div class="text-sm font-semibold text-[#b7bcc8]">Habits today</div>
    <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-white/6">
      <div
        class="h-full rounded-full bg-[#7c9cff] transition-all"
        style="width: {habitTotal > 0 ? (habitDone / habitTotal) * 100 : 0}%"
      ></div>
    </div>
  </div>
  <span class="text-sm font-bold tabular-nums">{habitDone}/{habitTotal}</span>
</a>

<!-- priorities -->
<div class="rounded-2xl border border-white/8 bg-[#171a21] p-4">
  <div class="mb-2 text-sm font-semibold text-[#b7bcc8]">Top priorities</div>
  {#if priorities.length === 0}
    <div class="text-[13px] text-[#5c616e]">
      Nothing pending. Capture a task in <b class="text-[#7c9cff]">Notes</b>.
    </div>
  {:else}
    <div class="space-y-2">
      {#each priorities as p (p.id)}
        <div class="flex items-start gap-3">
          <button
            class="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-[11px] transition {p.done
              ? 'border-[#7fe0a7] bg-[#7fe0a7]/25 text-[#7fe0a7]'
              : 'border-white/20'}"
            onclick={() => togglePriority(p.id, p.done)}
            aria-label="Toggle done"
          >
            {p.done ? '✓' : ''}
          </button>
          <span class="text-[14px] leading-snug {p.done ? 'line-through opacity-50' : ''}">{p.text}</span>
        </div>
      {/each}
    </div>
  {/if}
</div>
