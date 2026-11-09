<script lang="ts">
  import {
    CATEGORIES,
    INCOME_CATEGORIES,
    categoryIcon,
    db,
    type TxType,
  } from '../lib/db'
  import { fromDexie } from '../lib/query'
  import {
    money,
    monthLabel,
    shortMoney,
    today,
    toISO,
    fromISO,
    isSameMonth,
    addDays,
  } from '../lib/format'
  import PageHeader from '../lib/PageHeader.svelte'
  import BottomSheet from '../lib/BottomSheet.svelte'
  import { btn, input } from '../lib/ui'

  let month = $state(toISO(new Date()).slice(0, 7)) // YYYY-MM
  let adding = $state(false)

  const monthStart = $derived(month + '-01')
  const monthEnd = $derived(addDays(month + '-01', 32).slice(0, 7) + '-31')

  const txs = fromDexie(() =>
    db.transactions.where('date').between(monthStart, monthEnd, true, true).toArray(),
  )

  const spent = $derived(
    ($txs ?? []).filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
  )
  const income = $derived(
    ($txs ?? []).filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
  )

  const byCategory = $derived(() => {
    const map = new Map<string, number>()
    for (const t of $txs ?? []) {
      if (t.type !== 'expense') continue
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  })

  const grouped = $derived(() => {
    const days = new Map<string, typeof $txs>()
    for (const t of [...($txs ?? [])].sort((a, b) => b.createdAt - a.createdAt)) {
      if (!days.has(t.date)) days.set(t.date, [])
      days.get(t.date)!.push(t)
    }
    return [...days.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  })

  function shiftMonth(delta: number) {
    const d = fromISO(month + '-01')
    d.setMonth(d.getMonth() + delta)
    month = toISO(d).slice(0, 7)
  }

  async function remove(id?: number) {
    if (id !== undefined) await db.transactions.delete(id)
  }

  /* ---- add form ---- */
  let formType = $state<TxType>('expense')
  let formAmount = $state('')
  let formCategory = $state<string>(CATEGORIES[0].name)
  let formNote = $state('')
  let formDate = $state(today())

  const formValue = $derived(Number(formAmount))
  const valid = $derived(!Number.isNaN(formValue) && formValue > 0 && formDate !== '')

  async function save() {
    if (!valid) return
    await db.transactions.add({
      type: formType,
      amount: formValue,
      category: formCategory,
      note: formNote.trim() || undefined,
      date: formDate,
      createdAt: Date.now(),
    })
    formAmount = ''
    formNote = ''
    adding = false
    if (formDate.slice(0, 7) !== month) month = formDate.slice(0, 7)
  }

  $effect(() => {
    if (formType === 'expense' && !CATEGORIES.some((c) => c.name === formCategory)) {
      formCategory = CATEGORIES[0].name
    }
    if (formType === 'income' && !INCOME_CATEGORIES.some((c) => c.name === formCategory)) {
      formCategory = INCOME_CATEGORIES[0].name
    }
  })

  const chips = $derived(formType === 'expense' ? CATEGORIES : INCOME_CATEGORIES)
</script>

<PageHeader title="Money">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => (adding = true)}>+ Add</button>
  {/snippet}
</PageHeader>

<!-- month switcher -->
<div class="mb-4 flex items-center justify-between">
  <button class={btn.ghost} onclick={() => shiftMonth(-1)}>‹</button>
  <div class="text-sm font-semibold text-[#b7bcc8]">{monthLabel(month + '-01')}</div>
  <button class={btn.ghost} onclick={() => shiftMonth(1)}>›</button>
</div>

<!-- summary -->
<div class="mb-4 grid grid-cols-3 gap-2">
  <div class="rounded-2xl border border-white/8 bg-[#171a21] p-3 text-center">
    <div class="text-[11px] uppercase tracking-wide text-[#8a8f9c]">Spent</div>
    <div class="mt-1 text-[15px] font-bold text-[#ff8f8f]">{shortMoney(spent)}</div>
  </div>
  <div class="rounded-2xl border border-white/8 bg-[#171a21] p-3 text-center">
    <div class="text-[11px] uppercase tracking-wide text-[#8a8f9c]">In</div>
    <div class="mt-1 text-[15px] font-bold text-[#7fe0a7]">{shortMoney(income)}</div>
  </div>
  <div class="rounded-2xl border border-white/8 bg-[#171a21] p-3 text-center">
    <div class="text-[11px] uppercase tracking-wide text-[#8a8f9c]">Left</div>
    <div class="mt-1 text-[15px] font-bold">{shortMoney(income - spent)}</div>
  </div>
</div>

<!-- category breakdown -->
{#if byCategory().length > 0}
  <div class="mb-4 rounded-2xl border border-white/8 bg-[#171a21] p-4">
    <div class="mb-3 text-sm font-semibold text-[#b7bcc8]">By category</div>
    <div class="space-y-2.5">
      {#each byCategory() as [cat, amt] (cat)}
        {@const pct = spent > 0 ? Math.max(3, (amt / spent) * 100) : 0}
        <div class="flex items-center gap-3">
          <span class="w-6 text-center">{categoryIcon(cat)}</span>
          <span class="w-24 shrink-0 truncate text-[13px] text-[#c5c9d3]">{cat}</span>
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-white/6">
            <div class="h-full rounded-full bg-[#7c9cff]" style="width: {pct}%"></div>
          </div>
          <span class="w-16 text-right text-[13px] font-medium tabular-nums">{shortMoney(amt)}</span>
        </div>
      {/each}
    </div>
  </div>
{/if}

<!-- transactions -->
{#each grouped() as [date, list] (date)}
  <div class="mb-3">
    <div class="mb-1.5 flex justify-between px-1 text-[12px] font-medium text-[#8a8f9c]">
      <span>
        {isSameMonth(date, today()) && date === today()
          ? 'Today'
          : fromISO(date).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })}
      </span>
      <span class="tabular-nums">
        {money(
          list.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0),
        )}
      </span>
    </div>
    <div class="overflow-hidden rounded-2xl border border-white/8 bg-[#171a21]">
      {#each list as tx (tx.id)}
        <div
          class="flex items-center gap-3 border-b border-white/5 px-3 py-2.5 last:border-0"
        >
          <span class="text-lg">{categoryIcon(tx.category)}</span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-[14px] font-medium">{tx.note || tx.category}</div>
            <div class="text-[11px] text-[#8a8f9c]">
              {tx.category}{tx.type === 'income' ? ' · income' : ''}
            </div>
          </div>
          <span
            class="text-[14px] font-semibold tabular-nums {tx.type === 'income'
              ? 'text-[#7fe0a7]'
              : 'text-[#e7e9ee]'}"
          >
            {tx.type === 'income' ? '+' : '−'}{money(tx.amount)}
          </span>
          <button
            class="px-1 text-[#5c616e] active:text-red-400"
            aria-label="Delete transaction"
            onclick={() => remove(tx.id)}>✕</button
          >
        </div>
      {/each}
    </div>
  </div>
{/each}

{#if ($txs ?? []).length === 0}
  <div class="mt-8 text-center text-sm text-[#5c616e]">
    No transactions this month.<br />Tap <b class="text-[#7c9cff]">+ Add</b> to log your first spend.
  </div>
{/if}

<BottomSheet bind:open={adding} title="Add transaction">
  <div class="flex gap-2">
    <button
      class="flex-1 rounded-xl py-2.5 text-sm font-semibold transition {formType === 'expense'
        ? 'bg-[#ff8f8f]/15 text-[#ff8f8f] ring-1 ring-[#ff8f8f]/40'
        : 'bg-white/5 text-[#8a8f9c]'}"
      onclick={() => (formType = 'expense')}>Expense</button
    >
    <button
      class="flex-1 rounded-xl py-2.5 text-sm font-semibold transition {formType === 'income'
        ? 'bg-[#7fe0a7]/15 text-[#7fe0a7] ring-1 ring-[#7fe0a7]/40'
        : 'bg-white/5 text-[#8a8f9c]'}"
      onclick={() => (formType = 'income')}>Income</button
    >
  </div>

  <input
    class="{input} mt-3 text-center text-2xl font-bold"
    type="number"
    inputmode="decimal"
    placeholder="0"
    bind:value={formAmount}
  />

  <div class="mt-3 flex flex-wrap gap-2">
    {#each chips as c (c.name)}
      <button
        class="rounded-full border px-3 py-1.5 text-[13px] transition {formCategory === c.name
          ? 'border-[#7c9cff] bg-[#7c9cff]/15 text-[#7c9cff]'
          : 'border-white/10 bg-white/5 text-[#c5c9d3]'}"
        onclick={() => (formCategory = c.name)}
      >
        {c.icon} {c.name}
      </button>
    {/each}
  </div>

  <input class="{input} mt-3" placeholder="Note (optional)" bind:value={formNote} />
  <input class="{input} mt-3" type="date" bind:value={formDate} />

  <button class="{btn.primary} mt-4" class:opacity-40={!valid} disabled={!valid} onclick={save}>
    Save
  </button>
</BottomSheet>
