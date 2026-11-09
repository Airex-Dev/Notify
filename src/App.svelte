<script lang="ts">
  import { onMount } from 'svelte'
  import { writable } from 'svelte/store'
  import { fly } from 'svelte/transition'
  import { cubicOut } from 'svelte/easing'
  import { requestPermission, scheduleDailyCheckIns } from './lib/notify'
  import Dashboard from './views/Dashboard.svelte'
  import Money from './views/Money.svelte'
  import Notes from './views/Notes.svelte'
  import Calendar from './views/Calendar.svelte'
  import Habits from './views/Habits.svelte'
  import TabBar, { type Tab } from './lib/TabBar.svelte'

  const tab = writable<Tab>('dashboard')

  let mainEl = $state<HTMLElement>()

  onMount(() => {
    // Ask once for notification permission, then arm the daily check-ins.
    requestPermission().then(() => scheduleDailyCheckIns())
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
  } as const

  const View = $derived(views[$tab])
</script>

<div class="relative flex h-full flex-col overflow-hidden">
  <main bind:this={mainEl} class="scroll-y safe-top relative flex-1 px-4 pb-6">
    {#key $tab}
      <div in:fly={{ y: 14, duration: 320, easing: cubicOut }}>
        <View />
      </div>
    {/key}
  </main>
  <TabBar {tab} />
</div>
