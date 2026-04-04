import { describe, it, expect } from 'vitest'
import { countWorkingDays, getTotalWorkingDays, isWorkingDay } from '@/lib/calculations/working-days'
import { getHolidays } from '@/lib/calculations/holidays'

describe('isWorkingDay', () => {
  const holidays = getHolidays(2025, 'BY')

  it('Monday is a working day', () => {
    expect(isWorkingDay(new Date('2025-06-02'), holidays)).toBe(true)
  })

  it('Saturday is not a working day', () => {
    expect(isWorkingDay(new Date('2025-06-07'), holidays)).toBe(false)
  })

  it('Sunday is not a working day', () => {
    expect(isWorkingDay(new Date('2025-06-08'), holidays)).toBe(false)
  })

  it('Christmas Day is not a working day', () => {
    expect(isWorkingDay(new Date('2025-12-25'), holidays)).toBe(false)
  })
})

describe('countWorkingDays', () => {
  const holidays = getHolidays(2025, 'BY')

  it('counts working days in a full week (no holidays)', () => {
    // Week of 2025-06-02 to 2025-06-06
    expect(countWorkingDays(new Date('2025-06-02'), new Date('2025-06-06'), holidays)).toBe(5)
  })

  it('counts 0 for a weekend range', () => {
    expect(countWorkingDays(new Date('2025-06-07'), new Date('2025-06-08'), holidays)).toBe(0)
  })

  it('excludes holiday within range', () => {
    // 2025-12-24 (Wed) to 2025-12-26 (Fri): 25th and 26th are holidays in BY
    expect(countWorkingDays(new Date('2025-12-24'), new Date('2025-12-26'), holidays)).toBe(1)
  })

  it('returns 1 for same start and end on a working day', () => {
    expect(countWorkingDays(new Date('2025-06-02'), new Date('2025-06-02'), holidays)).toBe(1)
  })
})

describe('getTotalWorkingDays', () => {
  it('returns a plausible total for 2025 Bayern', () => {
    const total = getTotalWorkingDays(2025, 'BY')
    // Roughly 250 working days minus ~13 holidays = ~237-252 range
    expect(total).toBeGreaterThan(230)
    expect(total).toBeLessThan(260)
  })
})
