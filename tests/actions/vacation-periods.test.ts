import { describe, it, expect } from 'vitest'
import { buildOverlapErrorMessage } from '@/actions/vacation-periods'

describe('buildOverlapErrorMessage', () => {
  it('formats single overlap correctly', () => {
    const sick = [{ startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') }]
    const msg = buildOverlapErrorMessage(sick)
    expect(msg).toContain('03.06.2025')
    expect(msg).toContain('05.06.2025')
  })

  it('formats multiple overlaps correctly', () => {
    const sick = [
      { startDate: new Date('2025-06-03'), endDate: new Date('2025-06-05') },
      { startDate: new Date('2025-07-01'), endDate: new Date('2025-07-02') },
    ]
    const msg = buildOverlapErrorMessage(sick)
    expect(msg).toContain('03.06.2025')
    expect(msg).toContain('01.07.2025')
  })
})
