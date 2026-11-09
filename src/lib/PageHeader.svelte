<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    title,
    action,
    children,
  }: { title: string; action?: Snippet; children?: Snippet } = $props()
</script>

<div
  class="sticky top-0 z-20 -mx-4 mb-4 flex items-center justify-between gap-3 border-b border-white/5 bg-[#0b0d12]/75 px-4 pb-3 pt-4 backdrop-blur-xl"
>
  <h1 class="text-[26px] font-semibold leading-none tracking-[-0.02em]">{title}</h1>
  {#if action}
    <div class="flex items-center gap-2">{@render action()}</div>
  {/if}
</div>

{#if children}
  {@render children()}
{/if}
