import { describe, it, expect } from 'vitest'
import { budgetPercent, isOverBudget, remainingBudget, safeToSpendToday } from './budget'

describe('budget', () => {
  it('budgetPercent', () => {
    expect(budgetPercent(50, 100)).toBe(50)
    expect(budgetPercent(150, 100)).toBe(100)
    expect(budgetPercent(50, 0)).toBe(0)
  })
  it('isOverBudget', () => {
    expect(isOverBudget(150, 100)).toBe(true)
    expect(isOverBudget(50, 100)).toBe(false)
    expect(isOverBudget(50, 0)).toBe(false)
  })
  it('remainingBudget', () => {
    expect(remainingBudget(30, 100)).toBe(70)
  })
  it('safeToSpendToday', () => {
    expect(safeToSpendToday(30, 100)).toBe(70)
    expect(safeToSpendToday(150, 100)).toBe(0)
  })
})
