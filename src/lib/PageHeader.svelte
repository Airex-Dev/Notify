<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    title,
    action,
    children,
  }: { title: string; action?: Snippet; children?: Snippet } = $props()
</script>

<div class="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between border-b border-white/5 bg-[#0f1115]/95 px-4 py-3 backdrop-blur">
  <h1 class="text-xl font-bold tracking-tight">{title}</h1>
  {#if action}
    {@render action()}
  {/if}
</div>

{#if children}
  {@render children()}
{/if}
