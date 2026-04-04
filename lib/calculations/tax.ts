export function calcEntfernungspauschale(officeDays: number, oneWayDistanceKm: number): number {
  if (officeDays === 0) return 0
  const distanceDeduction =
    Math.min(oneWayDistanceKm, 20) * 0.30 +
    Math.max(oneWayDistanceKm - 20, 0) * 0.38
  return distanceDeduction * 2 * officeDays
}

export function calcHomeOfficePauschale(homeOfficeDays: number): number {
  return Math.min(homeOfficeDays, 210) * 6
}

export interface TaxSummaryInput {
  officeDays: number
  oneWayDistanceKm: number
  actualCostsEur: number
  homeOfficeDays: number
}

export interface TaxSummaryResult {
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
}

export function calcTaxSummary(input: TaxSummaryInput): TaxSummaryResult {
  const entfernungspauschale = calcEntfernungspauschale(input.officeDays, input.oneWayDistanceKm)
  return {
    entfernungspauschale,
    actualCosts: input.actualCostsEur,
    recommendActualCosts: input.actualCostsEur > entfernungspauschale,
    homeOfficePauschale: calcHomeOfficePauschale(input.homeOfficeDays),
  }
}
