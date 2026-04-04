import { describe, it, expect } from 'vitest'
import { calcEntfernungspauschale, calcHomeOfficePauschale, calcTaxSummary } from '@/lib/calculations/tax'

describe('calcEntfernungspauschale', () => {
  it('calculates correctly for distance <= 20km', () => {
    // 43 days × 10km × 0.30€ × 2 = 258€
    expect(calcEntfernungspauschale(43, 10)).toBeCloseTo(258, 2)
  })

  it('calculates correctly for distance > 20km', () => {
    // 100 days, 30km:
    // (min(30,20) × 0.30 + max(30-20,0) × 0.38) × 2 × 100
    // = (20×0.30 + 10×0.38) × 2 × 100
    // = (6 + 3.8) × 200 = 9.8 × 200 = 1960€
    expect(calcEntfernungspauschale(100, 30)).toBeCloseTo(1960, 2)
  })

  it('returns 0 for 0 office days', () => {
    expect(calcEntfernungspauschale(0, 10)).toBe(0)
  })
})

describe('calcHomeOfficePauschale', () => {
  it('calculates 6€ per day', () => {
    expect(calcHomeOfficePauschale(100)).toBe(600)
  })

  it('caps at 210 days (1260€)', () => {
    expect(calcHomeOfficePauschale(250)).toBe(1260)
  })

  it('returns 0 for 0 days', () => {
    expect(calcHomeOfficePauschale(0)).toBe(0)
  })
})

describe('calcTaxSummary', () => {
  it('recommends actual costs when higher than Entfernungspauschale', () => {
    const result = calcTaxSummary({
      officeDays: 43,
      oneWayDistanceKm: 10,
      actualCostsEur: 512,
      homeOfficeDays: 148,
    })
    expect(result.entfernungspauschale).toBeCloseTo(258, 2)
    expect(result.actualCosts).toBe(512)
    expect(result.recommendActualCosts).toBe(true)
    expect(result.homeOfficePauschale).toBe(888)
  })

  it('recommends Entfernungspauschale when higher than actual costs', () => {
    const result = calcTaxSummary({
      officeDays: 100,
      oneWayDistanceKm: 20,
      actualCostsEur: 200,
      homeOfficeDays: 50,
    })
    expect(result.recommendActualCosts).toBe(false)
  })
})
