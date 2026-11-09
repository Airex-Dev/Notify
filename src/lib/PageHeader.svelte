<script lang="ts">
  import type { Snippet } from 'svelte'
  import { tab } from '../lib/nav'
  import AppIcon from './AppIcon.svelte'

  let {
    title,
    action,
    back = false,
    children,
  }: { title: string; action?: Snippet; back?: boolean; children?: Snippet } = $props()

  function goBack() {
    tab.set('dashboard')
  }
  function openSettings() {
    tab.set('settings')
  }
</script>

<div
  class="sticky top-0 z-20 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-white/5 bg-[#0b0d12]/75 px-4 pb-3 pt-4 backdrop-blur-xl"
>
  <div class="flex items-center gap-2">
    {#if back}
      <button
        class="pressable grid h-9 w-9 place-items-center rounded-full text-[#8b91a1]"
        onclick={goBack}
        aria-label="Back"
      >
        <AppIcon name="chevron-left" size={20} />
      </button>
    {/if}
    <h1 class="text-[26px] font-semibold leading-none tracking-[-0.02em]">{title}</h1>
  </div>
  <div class="flex items-center gap-2">
    {#if action}
      {@render action()}
    {/if}
    {#if !back}
      <button
        class="pressable grid h-9 w-9 place-items-center rounded-full text-[#8b91a1]"
        onclick={openSettings}
        aria-label="Settings"
      >
        <AppIcon name="settings" size={18} />
      </button>
    {/if}
  </div>
</div>

{#if children}
  {@render children()}
{/if}
