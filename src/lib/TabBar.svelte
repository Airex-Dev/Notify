<script lang="ts" module>
  export type Tab = 'dashboard' | 'money' | 'notes' | 'calendar' | 'habits'
</script>

<script lang="ts">
  import type { Writable } from 'svelte/store'
  import AppIcon from './AppIcon.svelte'

  let { tab }: { tab: Writable<Tab> } = $props()

  const items: { id: Tab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Home', icon: 'home' },
    { id: 'money', label: 'Money', icon: 'wallet' },
    { id: 'notes', label: 'Notes', icon: 'notes' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar' },
    { id: 'habits', label: 'Habits', icon: 'check-circle' },
  ]

  const index = $derived(Math.max(0, items.findIndex((i) => i.id === $tab)))
</script>

<nav class="safe-bottom relative z-20 border-t border-white/5 bg-[#0b0d12]/80 backdrop-blur-xl">
  <div class="relative grid grid-cols-5 px-1 pt-1.5">
    <!-- sliding active pill -->
    <div
      class="pointer-events-none absolute inset-y-1.5 left-1 w-[calc((100%-0.5rem)/5)] transition-transform duration-[340ms] ease-[cubic-bezier(.22,1,.36,1)]"
      style="transform: translateX({index * 100}%)"
    >
      <div class="mx-1 h-full rounded-2xl bg-white/[0.06] ring-1 ring-inset ring-white/5"></div>
    </div>

    {#each items as item (item.id)}
      {@const active = $tab === item.id}
      <button
        data-tab={item.id}
        class="pressable relative z-10 flex flex-col items-center gap-1 rounded-2xl pb-1.5 pt-2"
        aria-current={active ? 'page' : undefined}
        onclick={() => ($tab = item.id)}
      >
        <AppIcon
          name={item.icon}
          size={22}
          strokeWidth={active ? 2.1 : 1.7}
          class="transition-all duration-300 {active
            ? 'scale-110 text-[#7c9cff]'
            : 'text-[#6b7181]'}"
        />
        <span
          class="text-[10px] font-medium tracking-wide transition-colors duration-300 {active
            ? 'text-[#7c9cff]'
            : 'text-[#6b7181]'}"
        >
          {item.label}
        </span>
      </button>
    {/each}
  </div>
</nav>
