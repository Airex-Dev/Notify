<script lang="ts">
  import type { Snippet } from 'svelte'

  let { children }: { children: Snippet } = $props()
</script>

<div
  class="rounded-2xl border border-white/8 bg-[#171a21] p-4 shadow-sm shadow-black/20"
>
  {@render children()}
</div>
