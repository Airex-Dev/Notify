<script lang="ts">
import { onMount } from 'svelte'
import { writable } from 'svelte/store'
import { requestPermission, scheduleDailyCheckIns } from './lib/notify'
import Dashboard from './views/Dashboard.svelte'
import Money from './views/Money.svelte'
import Notes from './views/Notes.svelte'
import Calendar from './views/Calendar.svelte'
import Habits from './views/Habits.svelte'
import TabBar, { type Tab } from './lib/TabBar.svelte'

const tab = writable<Tab>('dashboard')

onMount(() => {
  // Ask once for notification permission, then arm the daily check-ins.
  requestPermission().then(() => scheduleDailyCheckIns())
})

const views = {
  dashboard: Dashboard,
  money: Money,
  notes: Notes,
  calendar: Calendar,
  habits: Habits,
} as const
</script>

<div class="flex h-full flex-col bg-[#0f1115] text-[#e7e9ee]">
  <main class="scroll-y flex-1 safe-top">
    {#key $tab}
      {@const View = views[$tab]}
      <View />
    {/key}
  </main>
  <TabBar {tab} />
</div>
