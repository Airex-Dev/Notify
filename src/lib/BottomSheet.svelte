<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    open = $bindable(false),
    title,
    children,
  }: { open?: boolean; title: string; children: Snippet } = $props()
</script>

{#if open}
  <div
    class="fixed inset-0 z-30 bg-black/60"
    onclick={() => (open = false)}
    role="presentation"
  ></div>
  <div
    class="safe-bottom fixed inset-x-0 bottom-0 z-40 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-[#171a21] px-4 pt-3 pb-4"
    role="dialog"
    aria-modal="true"
  >
    <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20"></div>
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-lg font-semibold">{title}</h2>
      <button class="text-sm text-[#8a8f9c]" onclick={() => (open = false)}>Close</button>
    </div>
    {@render children()}
  </div>
{/if}
