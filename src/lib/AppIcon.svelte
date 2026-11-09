<script lang="ts">
  import { getIcon } from './icons'

  let {
    name,
    size = 20,
    strokeWidth = 1.8,
    class: className = '',
  }: { name: string; size?: number; strokeWidth?: number; class?: string } = $props()

  const Icon = $derived(getIcon(name))
</script>

<Icon {size} {strokeWidth} class={className} />
