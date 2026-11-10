import { describe, it, expect } from 'vitest'
import { currentStreak, longestStreak, weekScore } from './streaks'

describe('streaks', () => {
  it('currentStreak counts consecutive days ending today', () => {
    const dates = new Set(['2026-11-09', '2026-11-08', '2026-11-07'])
    expect(currentStreak(dates, '2026-11-09')).toBe(3)
  })

  it('currentStreak grace: today unchecked falls back to yesterday', () => {
    const dates = new Set(['2026-11-08', '2026-11-07'])
    expect(currentStreak(dates, '2026-11-09')).toBe(2)
  })

  it('currentStreak returns 0 when no recent activity', () => {
    const dates = new Set(['2026-11-01'])
    expect(currentStreak(dates, '2026-11-09')).toBe(0)
  })

  it('longestStreak finds best run', () => {
    const dates = new Set(['2026-11-01', '2026-11-02', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08'])
    expect(longestStreak(dates)).toBe(4)
  })

  it('weekScore counts days in window', () => {
    const dates = new Set(['2026-11-07', '2026-11-09'])
    expect(weekScore(dates, ['2026-11-03', '2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09'])).toBe(2)
  })
})
