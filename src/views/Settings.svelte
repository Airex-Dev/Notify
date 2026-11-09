<script lang="ts">
  import { db, getSetting, setSetting } from '../lib/db'
  import PageHeader from '../lib/PageHeader.svelte'
  import AppIcon from '../lib/AppIcon.svelte'
  import { btn, input } from '../lib/ui'

  let dailyBudget = $state(0)
  let morningTime = $state('08:30')
  let eveningTime = $state('23:30')
  let reminderOffset = $state(10)
  let exporting = $state(false)
  let importing = $state(false)
  let message = $state('')

  $effect(() => {
    getSetting<number>('dailyBudget', 0).then((v) => (dailyBudget = v))
    getSetting<string>('morningTime', '08:30').then((v) => (morningTime = v))
    getSetting<string>('eveningTime', '23:30').then((v) => (eveningTime = v))
    getSetting<number>('reminderOffset', 10).then((v) => (reminderOffset = v))
  })

  async function saveBudget() {
    const v = Number(dailyBudget)
    if (!Number.isNaN(v) && v >= 0) await setSetting('dailyBudget', v)
  }
  async function saveMorning() {
    await setSetting('morningTime', morningTime)
  }
  async function saveEvening() {
    await setSetting('eveningTime', eveningTime)
  }
  async function saveOffset() {
    const v = Number(reminderOffset)
    if (!Number.isNaN(v) && v >= 0) await setSetting('reminderOffset', v)
  }

  async function exportData() {
    exporting = true
    message = ''
    try {
      const data = {
        version: 1,
        exportedAt: Date.now(),
        transactions: await db.transactions.toArray(),
        notes: await db.notes.toArray(),
        events: await db.events.toArray(),
        habits: await db.habits.toArray(),
        habitChecks: await db.habitChecks.toArray(),
        settings: await db.settings.toArray(),
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `notify-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      message = 'Exported'
    } catch (e) {
      message = 'Export failed'
    } finally {
      exporting = false
    }
  }

  let fileInput: HTMLInputElement
  async function importData(e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0]
    if (!file) return
    importing = true
    message = ''
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      await db.transaction('rw', db.tables, async () => {
        await db.transactions.clear()
        await db.notes.clear()
        await db.events.clear()
        await db.habits.clear()
        await db.habitChecks.clear()
        await db.settings.clear()
        if (Array.isArray(data.transactions)) await db.transactions.bulkAdd(data.transactions)
        if (Array.isArray(data.notes)) await db.notes.bulkAdd(data.notes)
        if (Array.isArray(data.events)) await db.events.bulkAdd(data.events)
        if (Array.isArray(data.habits)) await db.habits.bulkAdd(data.habits)
        if (Array.isArray(data.habitChecks)) await db.habitChecks.bulkAdd(data.habitChecks)
        if (Array.isArray(data.settings)) await db.settings.bulkAdd(data.settings)
      })
      message = 'Imported. Reloading…'
      setTimeout(() => location.reload(), 800)
    } catch (err) {
      message = 'Import failed: invalid file'
    } finally {
      importing = false
      if (fileInput) fileInput.value = ''
    }
  }

  async function clearAll() {
    if (!confirm('Delete all data? This cannot be undone.')) return
    await db.transaction('rw', db.tables, async () => {
      await db.transactions.clear()
      await db.notes.clear()
      await db.events.clear()
      await db.habits.clear()
      await db.habitChecks.clear()
      await db.settings.clear()
    })
    message = 'All data cleared'
    setTimeout(() => location.reload(), 800)
  }
</script>

<PageHeader title="Settings" back />

<!-- budget -->
<div class="card mb-3 p-4">
  <div class="mb-2 text-[13px] font-semibold">Daily budget</div>
  <div class="flex gap-2">
    <input class={input} type="number" inputmode="decimal" bind:value={dailyBudget} onblur={saveBudget} />
  </div>
  <div class="mt-1.5 text-[11px] text-[#8b91a1]">Used on the Dashboard for spend tracking.</div>
</div>

<!-- check-ins -->
<div class="card mb-3 p-4">
  <div class="mb-3 text-[13px] font-semibold">Daily check-ins</div>
  <div class="flex items-center justify-between gap-3">
    <span class="inline-flex items-center gap-2 text-[13px]">
      <AppIcon name="sun" size={15} class="text-[#ffb86b]" />
      Morning
    </span>
    <input class="{input} w-28 text-center" type="time" bind:value={morningTime} onchange={saveMorning} />
  </div>
  <div class="mt-3 flex items-center justify-between gap-3">
    <span class="inline-flex items-center gap-2 text-[13px]">
      <AppIcon name="moon" size={15} class="text-[#b7a6ff]" />
      Evening
    </span>
    <input class="{input} w-28 text-center" type="time" bind:value={eveningTime} onchange={saveEvening} />
  </div>
</div>

<!-- reminders -->
<div class="card mb-3 p-4">
  <div class="mb-2 text-[13px] font-semibold">Event reminder</div>
  <div class="flex items-center justify-between gap-3">
    <span class="text-[13px] text-[#8b91a1]">Notify before event</span>
    <select class="{input} w-32" bind:value={reminderOffset} onchange={saveOffset}>
      <option value={0}>At time</option>
      <option value={5}>5 min</option>
      <option value={10}>10 min</option>
      <option value={15}>15 min</option>
      <option value={30}>30 min</option>
      <option value={60}>1 hour</option>
    </select>
  </div>
</div>

<!-- data -->
<div class="card mb-3 p-4">
  <div class="mb-3 text-[13px] font-semibold">Data</div>
  <div class="flex flex-col gap-2">
    <button class={btn.ghost} onclick={exportData} disabled={exporting}>
      <AppIcon name="download" size={15} />
      {exporting ? 'Exporting…' : 'Export backup (JSON)'}
    </button>
    <button class={btn.ghost} onclick={() => fileInput.click()} disabled={importing}>
      <AppIcon name="upload" size={15} />
      {importing ? 'Importing…' : 'Import backup (JSON)'}
    </button>
    <input bind:this={fileInput} type="file" accept="application/json" class="hidden" onchange={importData} />
    <button class="pressable inline-flex items-center gap-1.5 rounded-full border border-[#ff8f8f]/30 bg-[#ff8f8f]/10 px-3.5 py-2 text-[13px] font-medium text-[#ff8f8f]" onclick={clearAll}>
      <AppIcon name="trash" size={15} />
      Clear all data
    </button>
  </div>
  {#if message}
    <div class="mt-3 text-[12px] text-[#8b91a1]">{message}</div>
  {/if}
</div>

<div class="px-1 text-[11px] leading-relaxed text-[#5c6272]">
  Notify stores everything locally on your device. Export a backup before switching phones.
</div>
