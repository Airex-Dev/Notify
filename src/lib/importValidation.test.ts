import { describe, it, expect } from 'vitest'
import { validateImport, validateTransaction } from './importValidation'

describe('import validation', () => {
  it('accepts valid data', () => {
    expect(validateImport({ transactions: [], notes: [] })).toBe(true)
  })
  it('rejects non-object', () => {
    expect(validateImport(null)).toBe(false)
    expect(validateImport('str')).toBe(false)
  })
  it('rejects non-array collections', () => {
    expect(validateImport({ transactions: 'nope' })).toBe(false)
  })
  it('validates transactions', () => {
    expect(validateTransaction({ type: 'expense', amount: 10, category: 'Food', date: '2026-01-01' })).toBe(true)
    expect(validateTransaction({ type: 'expense', amount: 0, category: 'Food', date: '2026-01-01' })).toBe(false)
    expect(validateTransaction({ type: 'foo', amount: 10, category: 'Food', date: '2026-01-01' })).toBe(false)
  })
})
