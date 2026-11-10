export function budgetPercent(spent: number, budget: number): number {
  if (budget <= 0) return 0
  return Math.min(100, (spent / budget) * 100)
}

export function isOverBudget(spent: number, budget: number): boolean {
  return budget > 0 && spent > budget
}

export function remainingBudget(spent: number, budget: number): number {
  return budget - spent
}

export function safeToSpendToday(spent: number, budget: number): number {
  return Math.max(0, budget - spent)
}
