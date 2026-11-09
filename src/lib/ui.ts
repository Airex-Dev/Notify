/** Shared small UI bits used across views. */
export const btn = {
  primary:
    'pressable w-full rounded-2xl bg-[#7c9cff] py-3.5 text-center text-[15px] font-semibold text-[#0b0d12] shadow-[0_10px_30px_-10px_rgba(124,156,255,0.65)] disabled:opacity-40 disabled:shadow-none',
  ghost:
    'pressable inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-[#e8eaf0]',
  danger:
    'pressable rounded-xl border border-[#ff8f8f]/25 bg-[#ff8f8f]/10 px-3 py-2 text-sm text-[#ff8f8f]',
  icon: 'pressable grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-[#e8eaf0]',
}

export const input =
  'w-full rounded-2xl border border-white/8 bg-black/25 px-4 py-3 text-[15px] text-[#e8eaf0] placeholder:text-[#5c6272] outline-none transition focus:border-[#7c9cff]/50 focus:ring-4 focus:ring-[#7c9cff]/10'
