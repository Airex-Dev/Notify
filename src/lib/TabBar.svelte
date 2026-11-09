<script lang="ts" module>
  export type Tab = 'dashboard' | 'money' | 'notes' | 'calendar' | 'habits'
</script>

<script lang="ts">
  import type { Writable } from 'svelte/store'

  export let tab: Writable<Tab>

  const items: { id: Tab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Home', icon: '🏠' },
    { id: 'money', label: 'Money', icon: '💰' },
    { id: 'notes', label: 'Notes', icon: '📝' },
    { id: 'calendar', label: 'Calendar', icon: '📅' },
    { id: 'habits', label: 'Habits', icon: '✅' },
  ]
</script>

<nav class="safe-bottom grid grid-cols-5 border-t border-white/10 bg-[#14161c]">
  {#each items as item (item.id)}
    <button
      class="flex flex-col items-center gap-0.5 py-2 text-[11px] transition-colors"
      class:text-[#7c9cff]={$tab === item.id}
      class:text-[#8a8f9c]={$tab !== item.id}
      onclick={() => ($tab = item.id)}
    >
      <span class="text-lg leading-none" class:grayscale={$tab !== item.id} class:opacity-70={$tab !== item.id}
        >{item.icon}</span
      >
      <span class="font-medium">{item.label}</span>
    </button>
  {/each}
</nav>
