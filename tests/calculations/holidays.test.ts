import { describe, it, expect } from 'vitest'
import { getHolidays, isHoliday } from '@/lib/calculations/holidays'

describe('getHolidays', () => {
  it('returns German national holidays for Bayern 2025', () => {
    const holidays = getHolidays(2025, 'BY')
    const dates = holidays.map(d => d.toISOString().slice(0, 10))
    expect(dates).toContain('2025-01-01') // Neujahr
    expect(dates).toContain('2025-10-03') // Tag der Deutschen Einheit
    expect(dates).toContain('2025-11-01') // Allerheiligen (BY only)
  })

  it('returns Allerheiligen for Bayern but not Berlin', () => {
    const byHolidays = getHolidays(2025, 'BY').map(d => d.toISOString().slice(0, 10))
    const beHolidays = getHolidays(2025, 'BE').map(d => d.toISOString().slice(0, 10))
    expect(byHolidays).toContain('2025-11-01')
    expect(beHolidays).not.toContain('2025-11-01')
  })

  it('returns Frauentag for Berlin but not Bayern', () => {
    const beHolidays = getHolidays(2025, 'BE').map(d => d.toISOString().slice(0, 10))
    const byHolidays = getHolidays(2025, 'BY').map(d => d.toISOString().slice(0, 10))
    expect(beHolidays).toContain('2025-03-08')
    expect(byHolidays).not.toContain('2025-03-08')
  })
})

describe('isHoliday', () => {
  it('recognizes Christmas as holiday in all states', () => {
    expect(isHoliday(new Date('2025-12-25'), getHolidays(2025, 'NW'))).toBe(true)
  })

  it('treats regular working day as not a holiday', () => {
    expect(isHoliday(new Date('2025-06-02'), getHolidays(2025, 'BY'))).toBe(false)
  })
})
