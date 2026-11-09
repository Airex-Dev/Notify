<script lang="ts">
  import type { Snippet } from 'svelte'

  let {
    children,
    pressable = false,
    class: className = '',
  }: { children: Snippet; pressable?: boolean; class?: string } = $props()
</script>

<div class="card {pressable ? 'pressable' : ''} {className}">
  {@render children()}
</div>
