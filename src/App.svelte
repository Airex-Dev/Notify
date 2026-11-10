<script lang="ts">
  import { onMount } from 'svelte'
  import { cubicOut } from 'svelte/easing'
  import { tab, openAddExpense, openNewNote } from './lib/nav'
  import { requestPermission, scheduleDailyCheckIns } from './lib/notify'
  import { App as CapApp } from '@capacitor/app'
  import Dashboard from './views/Dashboard.svelte'
  import Money from './views/Money.svelte'
  import Notes from './views/Notes.svelte'
  import Calendar from './views/Calendar.svelte'
  import Habits from './views/Habits.svelte'
  import Settings from './views/Settings.svelte'
  import TabBar, { type Tab } from './lib/TabBar.svelte'
import Toast from './lib/Toast.svelte'

  let mainEl = $state<HTMLElement>()

  onMount(() => {
    // Ask once for notification permission, then arm the daily check-ins.
    requestPermission().then(() => scheduleDailyCheckIns())

    // App-icon shortcuts / deep links
    const handleUrl = (url: string) => {
      if (url.includes('add-expense') || url.includes('add_expense')) {
        tab.set('money')
        openAddExpense.set(true)
      } else if (url.includes('new-note') || url.includes('new_note')) {
        tab.set('notes')
        openNewNote.set(true)
      }
    }
    CapApp.addListener('appUrlOpen', ({ url }) => handleUrl(url)).catch(() => {})
    CapApp.getLaunchUrl()
      .then((r) => {
        if (r?.url) handleUrl(r.url)
      })
      .catch(() => {})

    // Web fallback via query params
    const params = new URLSearchParams(window.location.search)
    if (params.get('add') === 'expense') {
      tab.set('money')
      openAddExpense.set(true)
    } else if (params.get('add') === 'note') {
      tab.set('notes')
      openNewNote.set(true)
    }
  })

  // New tab → start at the top, like a native app.
  $effect(() => {
    $tab
    mainEl?.scrollTo({ top: 0 })
  })

  const views = {
    dashboard: Dashboard,
    money: Money,
    notes: Notes,
    calendar: Calendar,
    habits: Habits,
    settings: Settings,
  } as const

  const View = $derived(views[$tab])

  /**
   * Single, subtle settle for a view change. Starts part-visible so there is
   * no blank flash while the old view is already gone.
   */
  function viewIn(_node: HTMLElement) {
    return {
      duration: 280,
      easing: cubicOut,
      css: (t: number) =>
        `opacity: ${0.4 + 0.6 * t}; transform: translateY(${(1 - t) * 10}px)`,
    }
  }
</script>

<div class="relative flex h-full flex-col overflow-hidden">
  <main bind:this={mainEl} class="scroll-y safe-top relative flex-1 px-4 pb-6">
    {#key $tab}
      <div in:viewIn>
        <View />
      </div>
    {/key}
  </main>
  <TabBar {tab} />
  <Toast />
</div>
