<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fade } from 'svelte/transition'
  import { cubicIn, cubicOut } from 'svelte/easing'
  import AppIcon from './AppIcon.svelte'

  let {
    open = $bindable(false),
    title,
    children,
  }: { open?: boolean; title: string; children: Snippet } = $props()

  function sheetIn(_node: HTMLElement) {
    return {
      duration: 360,
      easing: cubicOut,
      css: (t: number) => `transform: translateY(${(1 - t) * 100}%)`,
    }
  }

  function sheetOut(_node: HTMLElement) {
    return {
      duration: 220,
      easing: cubicIn,
      css: (t: number) => `transform: translateY(${(1 - t) * 100}%)`,
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape') open = false
  }}
/>

{#if open}
  <div
    class="fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px]"
    transition:fade={{ duration: 220 }}
    onclick={() => (open = false)}
    role="presentation"
  ></div>
  <div
    class="safe-bottom fixed inset-x-0 bottom-0 z-40 mx-auto max-h-[88dvh] max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] border-t border-white/10 bg-[#14171e] px-5 pt-3 pb-5 shadow-[0_-24px_70px_-24px_rgba(0,0,0,0.9)]"
    in:sheetIn
    out:sheetOut
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15"></div>
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-[18px] font-semibold tracking-[-0.01em]">{title}</h2>
      <button
        class="pressable grid h-8 w-8 place-items-center rounded-full bg-white/5 text-[#8b91a1]"
        onclick={() => (open = false)}
        aria-label="Close"
      >
        <AppIcon name="x" size={16} />
      </button>
    </div>
    {@render children()}
  </div>
{/if}
