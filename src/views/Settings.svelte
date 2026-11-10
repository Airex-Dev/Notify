<script lang="ts">
  import { db, getSetting, setSetting } from '../lib/db'
  import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
  import { Share } from '@capacitor/share'
  import { requestPermission, scheduleReminder, cancelReminder } from '../lib/notify'
  import { validateImport } from '../lib/importValidation'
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
  let lastBackupAt = $state<number | null>(null)
  let mergeMode = $state(false)
  let notifStatus = $state('unknown')
  let testingNotif = $state(false)

  async function checkNotif() {
    const ok = await requestPermission()
    notifStatus = ok ? 'granted' : 'denied'
  }

  async function testNotif() {
    testingNotif = true
    try {
      const { sendTestNotification } = await import('../lib/notify')
      const ok = await sendTestNotification()
      notifStatus = ok ? 'test sent (5s)' : 'test failed'
    } catch {
      notifStatus = 'test failed'
    } finally {
      testingNotif = false
    }
  }

  $effect(() => {
    getSetting<number>('dailyBudget', 0).then((v) => (dailyBudget = v))
    getSetting<string>('morningTime', '08:30').then((v) => (morningTime = v))
    getSetting<string>('eveningTime', '23:30').then((v) => (eveningTime = v))
    getSetting<number>('reminderOffset', 10).then((v) => (reminderOffset = v))
    getSetting<number | null>('lastBackupAt', null).then((v) => (lastBackupAt = v))
    checkNotif()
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

  async function saveFile(filename: string, content: string): Promise<void> {
    try {
      const { uri } = await Filesystem.writeFile({
        path: filename,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      await Share.share({ title: filename, url: uri, dialogTitle: 'Save backup' })
      return
    } catch {
      // Web fallback
    }
    const blob = new Blob([content], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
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
      const filename = `notify-backup-${new Date().toISOString().slice(0, 10)}.json`
      await saveFile(filename, JSON.stringify(data, null, 2))
      lastBackupAt = Date.now()
      await setSetting('lastBackupAt', lastBackupAt)
      message = 'Exported'
    } catch (e) {
      message = 'Export failed'
    } finally {
      exporting = false
    }
  }

  async function shareBackup() {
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
      const filename = `notify-backup-${new Date().toISOString().slice(0, 10)}.json`
      await saveFile(filename, JSON.stringify(data, null, 2))
      lastBackupAt = Date.now()
      await setSetting('lastBackupAt', lastBackupAt)
      message = 'Shared'
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') message = 'Share failed'
    } finally {
      exporting = false
    }
  }

  async function autoSnapshot() {
    try {
      const data = {
        version: 1,
        exportedAt: Date.now(),
        auto: true,
        transactions: await db.transactions.toArray(),
        notes: await db.notes.toArray(),
        events: await db.events.toArray(),
        habits: await db.habits.toArray(),
        habitChecks: await db.habitChecks.toArray(),
        settings: await db.settings.toArray(),
      }
      await saveFile(
        `notify-autosnapshot-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(data, null, 2),
      )
    } catch {
      /* ignore */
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
      if (!validateImport(data)) throw new Error('invalid')
      await autoSnapshot()
      await db.transaction('rw', db.tables, async () => {
        if (!mergeMode) {
          await db.transactions.clear()
          await db.notes.clear()
          await db.events.clear()
          await db.habits.clear()
          await db.habitChecks.clear()
          await db.settings.clear()
        }
        if (Array.isArray(data.transactions)) {
          const existing = new Set((await db.transactions.toArray()).map((x) => x.id))
          const toAdd = mergeMode ? data.transactions.filter((x: any) => !existing.has(x.id)) : data.transactions
          if (toAdd.length) await db.transactions.bulkAdd(toAdd as any)
        }
        if (Array.isArray(data.notes)) {
          const existing = new Set((await db.notes.toArray()).map((x) => x.id))
          const toAdd = mergeMode ? data.notes.filter((x: any) => !existing.has(x.id)) : data.notes
          if (toAdd.length) await db.notes.bulkAdd(toAdd as any)
        }
        if (Array.isArray(data.events)) {
          const existing = new Set((await db.events.toArray()).map((x) => x.id))
          const toAdd = mergeMode ? data.events.filter((x: any) => !existing.has(x.id)) : data.events
          if (toAdd.length) await db.events.bulkAdd(toAdd as any)
        }
        if (Array.isArray(data.habits)) {
          const existing = new Set((await db.habits.toArray()).map((x) => x.id))
          const toAdd = mergeMode ? data.habits.filter((x: any) => !existing.has(x.id)) : data.habits
          if (toAdd.length) await db.habits.bulkAdd(toAdd as any)
        }
        if (Array.isArray(data.habitChecks)) {
          const toAdd = mergeMode ? data.habitChecks : data.habitChecks
          if (toAdd.length) await db.habitChecks.bulkAdd(toAdd as any)
        }
        if (Array.isArray(data.settings) && !mergeMode) {
          await db.settings.bulkAdd(data.settings as any)
        }
      })
      const importedEvents = await db.events.toArray()
      for (const ev of importedEvents) if (ev.remind && ev.id) await scheduleReminder({ ...ev, id: ev.id })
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
    const evs = await db.events.toArray()
    for (const ev of evs) if (ev.id) await cancelReminder(ev.id)
    await autoSnapshot()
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

<!-- backup status -->
{#if lastBackupAt === null || Date.now() - lastBackupAt > 7 * 24 * 60 * 60 * 1000}
  <div class="card mb-3 flex items-center gap-3 border-[#ffb86b]/30 bg-[#ffb86b]/5 p-3.5">
    <AppIcon name="download" size={16} class="text-[#ffb86b]" />
    <div class="min-w-0 flex-1 text-[12px] text-[#b7bcc8]">
      {lastBackupAt === null ? 'No backup yet.' : 'Last backup over a week ago.'} Back up your data.
    </div>
    <button class="pressable text-[12px] font-semibold text-[#ffb86b]" onclick={shareBackup}>
      Back up
    </button>
  </div>
{/if}

<!-- notifications -->
<div class="card mb-3 p-4">
  <div class="mb-3 text-[13px] font-semibold">Notifications</div>
  <div class="flex items-center justify-between gap-3">
    <span class="text-[13px] text-[#8b91a1]">Permission</span>
    <span class="text-[13px] font-medium {notifStatus === 'granted' ? 'text-[#7fe0a7]' : 'text-[#ff8f8f]'}">
      {notifStatus}
    </span>
  </div>
  <button class="{btn.ghost} mt-3" onclick={checkNotif}>
    <AppIcon name="bell" size={15} />
    Re-check
  </button>
  <button class="{btn.ghost} mt-2" onclick={testNotif} disabled={testingNotif}>
    <AppIcon name="bell" size={15} />
    {testingNotif ? 'Sending…' : 'Send test notification'}
  </button>
  <div class="mt-2 text-[11px] text-[#5c6272]">
    On Android, disable battery optimization for Notify to avoid dropped reminders.
  </div>
</div>

<!-- data -->
<div class="card mb-3 p-4">
  <div class="mb-3 text-[13px] font-semibold">Data</div>
  <div class="mb-2 text-[11px] text-[#8b91a1]">
    {lastBackupAt
      ? `Last backed up ${new Date(lastBackupAt).toLocaleDateString()}`
      : 'Never backed up'}
  </div>
  <div class="flex flex-col gap-2">
    <button class={btn.ghost} onclick={exportData} disabled={exporting}>
      <AppIcon name="download" size={15} />
      {exporting ? 'Exporting…' : 'Export backup (JSON)'}
    </button>
    <button class={btn.ghost} onclick={shareBackup} disabled={exporting}>
      <AppIcon name="upload" size={15} />
      {exporting ? 'Sharing…' : 'Share backup'}
    </button>
    <div class="flex items-center gap-2">
      <label class="flex items-center gap-2 text-[12px] text-[#8b91a1]">
        <input type="checkbox" bind:checked={mergeMode} class="h-4 w-4 accent-[#7c9cff]" />
        Merge on import
      </label>
    </div>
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
