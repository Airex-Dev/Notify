<script lang="ts">
  import { toasts, dismissToast } from '../lib/toast'

  function run(action: { label: string; fn: () => void | Promise<void> }, id: number) {
    dismissToast(id)
    void action.fn()
  }
</script>

<div class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4">
  {#each $toasts as t (t.id)}
    <div
      class="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#1a1e27] px-4 py-3 text-[13px] shadow-lg"
    >
      <span class="min-w-0 flex-1 truncate">{t.message}</span>
      {#if t.action}
        <button
          class="pressable shrink-0 font-semibold text-[#7c9cff]"
          onclick={() => run(t.action!, t.id)}
        >
          {t.action.label}
        </button>
      {/if}
      <button
        class="pressable shrink-0 text-[#5c6272]"
        onclick={() => dismissToast(t.id)}
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  {/each}
</div>
