import { describe, it, expect } from 'vitest'
import { detectOverlapWithVacation, detectOverlapWithSick } from '@/actions/sick-periods'

// Test the pure overlap detection functions (no DB calls)
describe('detectOverlapWithVacation', () => {
  it('detects overlap when sick period falls within vacation', () => {
    const vacation = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-14') }
    const sick = { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }
    expect(detectOverlapWithVacation([vacation], sick)).toHaveLength(1)
  })

  it('detects no overlap for adjacent periods', () => {
    const vacation = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-07') }
    const sick = { startDate: new Date('2025-06-08'), endDate: new Date('2025-06-10') }
    expect(detectOverlapWithVacation([vacation], sick)).toHaveLength(0)
  })
})

describe('detectOverlapWithSick', () => {
  it('detects overlap when vacation falls within existing sick period', () => {
    const sick = { startDate: new Date('2025-06-01'), endDate: new Date('2025-06-14') }
    const vacation = { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }
    expect(detectOverlapWithSick([sick], vacation)).toHaveLength(1)
  })
})
