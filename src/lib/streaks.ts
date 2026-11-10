export function currentStreak(dates: Set<string>, today: string): number {
  let n = 0
  let day = today
  if (!dates.has(day)) day = addDays(day, -1)
  while (dates.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

export function longestStreak(dates: Set<string>): number {
  const sorted = [...dates].sort()
  let best = 0
  let cur = 0
  let prev: string | null = null
  for (const d of sorted) {
    if (prev && addDays(prev, 1) === d) cur++
    else cur = 1
    if (cur > best) best = cur
    prev = d
  }
  return best
}

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  date.setDate(date.getDate() + delta)
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function weekScore(dates: Set<string>, last7: string[]): number {
  return last7.filter((d) => dates.has(d)).length
}
