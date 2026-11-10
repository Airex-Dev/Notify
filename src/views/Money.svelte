<script lang="ts">
  import {
    CATEGORIES,
    INCOME_CATEGORIES,
    categoryIcon,
    db,
    type Transaction,
    type TxType,
  } from '../lib/db'
  import { liveQuery } from 'dexie'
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
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'
  import { showToast } from '../lib/toast'

  let month = $state(toISO(new Date()).slice(0, 7)) // YYYY-MM
  let adding = $state(false)
  let editingId = $state<number | null>(null)
  let query = $state('')

  const monthStart = $derived(month + '-01')
  const monthEnd = $derived.by(() => {
    const [y, m] = month.split('-').map(Number)
    const last = new Date(y, m, 0).getDate()
    return `${month}-${String(last).padStart(2, '0')}`
  })

  let txs = $state<Transaction[]>([])
  $effect(() => {
    const ms = monthStart
    const me = monthEnd
    const sub = liveQuery(() =>
      db.transactions.where('date').between(ms, me, true, true).toArray(),
    ).subscribe({
      next: (v) => (txs = v),
      error: (e) => console.error('dexie liveQuery error', e),
    })
    return () => sub.unsubscribe()
  })

  const q = $derived(query.trim().toLowerCase())
  const filteredTxs = $derived(
    q
      ? txs.filter(
          (t) =>
            t.category.toLowerCase().includes(q) ||
            (t.note ?? '').toLowerCase().includes(q),
        )
      : txs,
  )

  const spent = $derived(
    filteredTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
  )
  const income = $derived(
    filteredTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
  )

  const byCategory = $derived(() => {
    const map = new Map<string, number>()
    for (const t of filteredTxs) {
      if (t.type !== 'expense') continue
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  })

  const grouped = $derived(() => {
    const days = new Map<string, Transaction[]>()
    for (const t of [...filteredTxs].sort((a, b) => b.createdAt - a.createdAt)) {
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

  function openEdit(tx: Transaction) {
    editingId = tx.id ?? null
    formType = tx.type
    formAmount = String(tx.amount)
    formCategory = tx.category
    formNote = tx.note ?? ''
    formDate = tx.date
    adding = true
  }

  function resetForm() {
    editingId = null
    formType = 'expense'
    formAmount = ''
    formCategory = CATEGORIES[0].name
    formNote = ''
    formDate = today()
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
    if (editingId !== null) {
      await db.transactions.update(editingId, {
        type: formType,
        amount: formValue,
        category: formCategory,
        note: formNote.trim() || undefined,
        date: formDate,
      })
    } else {
      await db.transactions.add({
        type: formType,
        amount: formValue,
        category: formCategory,
        note: formNote.trim() || undefined,
        date: formDate,
        createdAt: Date.now(),
      })
    }
    resetForm()
    adding = false
    if (formDate.slice(0, 7) !== month) month = formDate.slice(0, 7)
  }

  async function deleteTx() {
    if (editingId !== null) {
      const tx = await db.transactions.get(editingId)
      await db.transactions.delete(editingId)
      resetForm()
      adding = false
      if (tx) {
        showToast('Transaction deleted', {
          label: 'Undo',
          fn: async () => {
            await db.transactions.put(tx)
          },
        })
      }
    }
  }

  $effect(() => {
    if (formType === 'expense' && !CATEGORIES.some((c) => c.name === formCategory)) {
      formCategory = CATEGORIES[0].name
    }
    if (formType === 'income' && !INCOME_CATEGORIES.some((c) => c.name === formCategory)) {
      formCategory = INCOME_CATEGORIES[0].name
    }
  })

  $effect(() => {
    if (!adding) resetForm()
  })

  const chips = $derived(formType === 'expense' ? CATEGORIES : INCOME_CATEGORIES)
</script>

<PageHeader title="Money">
  {#snippet action()}
    <button class={btn.ghost} onclick={() => { resetForm(); adding = true }}>
      <AppIcon name="plus" size={15} strokeWidth={2.2} />
      Add
    </button>
  {/snippet}
</PageHeader>

<!-- month switcher -->
<div class="mb-3 flex items-center justify-between rounded-2xl border border-white/6 bg-white/[0.03] p-1">
  <button
    class="pressable grid h-9 w-9 place-items-center rounded-xl text-[#8b91a1]"
    aria-label="Previous month"
    onclick={() => shiftMonth(-1)}
  >
    <AppIcon name="chevron-left" size={18} />
  </button>
  <div class="text-[13px] font-semibold tracking-wide">{monthLabel(month + '-01')}</div>
  <button
    class="pressable grid h-9 w-9 place-items-center rounded-xl text-[#8b91a1]"
    aria-label="Next month"
    onclick={() => shiftMonth(1)}
  >
    <AppIcon name="chevron-right" size={18} />
  </button>
</div>

<!-- search -->
<div class="relative mb-3">
  <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5c6272]">
    <AppIcon name="search" size={16} />
  </span>
  <input class="{input} pl-10" placeholder="Search transactions" bind:value={query} />
</div>

<!-- summary -->
<div class="card mb-3 grid grid-cols-3 divide-x divide-white/6">
  <div class="px-2 py-3.5 text-center">
    <div class="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">Spent</div>
    <div class="mt-1 text-[15px] font-semibold tabular-nums text-[#ff8f8f]">{shortMoney(spent)}</div>
  </div>
  <div class="px-2 py-3.5 text-center">
    <div class="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">In</div>
    <div class="mt-1 text-[15px] font-semibold tabular-nums text-[#7fe0a7]">{shortMoney(income)}</div>
  </div>
  <div class="px-2 py-3.5 text-center">
    <div class="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8b91a1]">Left</div>
    <div
      class="mt-1 text-[15px] font-semibold tabular-nums {income - spent < 0
        ? 'text-[#ff8f8f]'
        : ''}"
    >
      {shortMoney(income - spent)}
    </div>
  </div>
</div>

<!-- category breakdown -->
{#if byCategory().length > 0}
  <div class="card mb-3 p-4">
    <div class="mb-3 text-[13px] font-semibold">By category</div>
    <div class="space-y-3">
      {#each byCategory() as [cat, amt], i (cat)}
        {@const pct = spent > 0 ? Math.max(3, (amt / spent) * 100) : 0}
        <div class="flex items-center gap-3">
          <span class="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/5 text-[#b7bcc8]">
            <AppIcon name={categoryIcon(cat)} size={14} />
          </span>
          <span class="w-20 shrink-0 truncate text-[12px] text-[#c5c9d3]">{cat}</span>
          <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-white/6">
            <div
              class="grow-x h-full rounded-full bg-[#7c9cff]"
              style="width: {pct}%; --delay: {i * 60}ms"
            ></div>
          </div>
          <span class="w-14 text-right text-[12px] font-medium tabular-nums">{shortMoney(amt)}</span>
        </div>
      {/each}
    </div>
  </div>
{/if}

<!-- transactions -->
{#each grouped() as [date, list], gi (date)}
  <div class="mb-3">
    <div class="mb-1.5 flex justify-between px-1 text-[11px] font-medium text-[#8b91a1]">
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
    <div class="card overflow-hidden p-0">
      {#each list as tx (tx.id)}
        <button
          class="pressable flex w-full items-center gap-3 border-b border-white/5 px-3 py-2.5 text-left last:border-0"
          onclick={() => openEdit(tx)}
        >
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/5 text-[#b7bcc8]">
            <AppIcon name={categoryIcon(tx.category)} size={16} />
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-[14px] font-medium">{tx.note || tx.category}</div>
            <div class="text-[11px] text-[#8b91a1]">
              {tx.category}{tx.type === 'income' ? ' · income' : ''}
            </div>
          </div>
          <span
            class="text-[14px] font-semibold tabular-nums {tx.type === 'income'
              ? 'text-[#7fe0a7]'
              : 'text-[#e8eaf0]'}"
          >
            {tx.type === 'income' ? '+' : '−'}{money(tx.amount)}
          </span>
          <AppIcon name="chevron-right" size={14} class="shrink-0 text-[#3d414b]" />
        </button>
      {/each}
    </div>
  </div>
{/each}

{#if filteredTxs.length === 0}
  <div class="mt-10 flex flex-col items-center text-center">
    <span class="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/5 text-[#5c6272]">
      <AppIcon name="wallet" size={22} />
    </span>
    <div class="text-[13px] leading-relaxed text-[#5c6272]">
      No transactions this month.<br />Tap <span class="text-[#7c9cff]">Add</span> to log your first spend.
    </div>
  </div>
{/if}

<BottomSheet bind:open={adding} title={editingId !== null ? 'Edit transaction' : 'Add transaction'}>
  <div class="relative mb-3 grid grid-cols-2 rounded-2xl bg-black/25 p-1">
    <div
      class="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] {formType ===
      'expense'
        ? 'bg-[#ff8f8f]/15 ring-1 ring-inset ring-[#ff8f8f]/30'
        : 'bg-[#7fe0a7]/15 ring-1 ring-inset ring-[#7fe0a7]/30'}"
      style="transform: translateX({formType === 'expense' ? 0 : 100}%)"
    ></div>
    <button
      class="relative z-10 rounded-xl py-2.5 text-sm font-semibold transition-colors {formType ===
      'expense'
        ? 'text-[#ff8f8f]'
        : 'text-[#8b91a1]'}"
      onclick={() => (formType = 'expense')}>Expense</button
    >
    <button
      class="relative z-10 rounded-xl py-2.5 text-sm font-semibold transition-colors {formType ===
      'income'
        ? 'text-[#7fe0a7]'
        : 'text-[#8b91a1]'}"
      onclick={() => (formType = 'income')}>Income</button
    >
  </div>

  <input
    class="{input} text-center text-[28px] font-semibold tabular-nums"
    type="number"
    inputmode="decimal"
    placeholder="0"
    bind:value={formAmount}
  />

  <div class="mt-3 flex flex-wrap gap-2">
    {#each chips as c (c.name)}
      <button
        class="pressable inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] {formCategory ===
        c.name
          ? 'border-[#7c9cff] bg-[#7c9cff]/15 text-[#7c9cff]'
          : 'border-white/10 bg-white/5 text-[#c5c9d3]'}"
        onclick={() => (formCategory = c.name)}
      >
        <AppIcon name={c.icon} size={14} />
        {c.name}
      </button>
    {/each}
  </div>

  <input class="{input} mt-3" placeholder="Note (optional)" bind:value={formNote} />
  <input class="{input} mt-3" type="date" bind:value={formDate} />

  {#if editingId !== null}
    <button
      class="pressable mt-3 w-full rounded-2xl border border-[#ff8f8f]/30 bg-[#ff8f8f]/10 py-3 text-[14px] font-medium text-[#ff8f8f]"
      onclick={deleteTx}
    >
      Delete transaction
    </button>
  {/if}
  <button class="{btn.primary} mt-3" class:opacity-40={!valid} disabled={!valid} onclick={save}>
    Save
  </button>
</BottomSheet>
