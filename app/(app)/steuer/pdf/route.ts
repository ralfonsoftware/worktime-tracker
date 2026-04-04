// @ts-ignore
import { renderToBuffer } from '@react-pdf/renderer'
import { TaxReportPDF } from '@/lib/pdf/tax-report'
import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import { NextResponse } from 'next/server'
import React from 'react'

export async function GET() {
  const year = new Date().getFullYear()
  const profile = await getProfile()
  if (!profile) return NextResponse.json({ error: 'No profile' }, { status: 400 })

  const [officeVisits, sickPeriods, vacationPeriods, actualCosts] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
    getTotalOfficeCosts(year),
  ])

  const totalWorkingDays = getTotalWorkingDays(year, profile.bundesland)
  const sickDays = sickPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const vacationDays = vacationPeriods.reduce((sum, p) => sum + p.workingDays, 0)
  const officeDays = officeVisits.length
  const homeOfficeDays = Math.max(0, totalWorkingDays - sickDays - vacationDays - officeDays)
  const taxSummary = calcTaxSummary({
    officeDays,
    oneWayDistanceKm: Number(profile.oneWayDistanceKm ?? 0),
    actualCostsEur: actualCosts,
    homeOfficeDays,
  })

  const element = React.createElement(TaxReportPDF, {
    year,
    officeDays,
    homeOfficeDays,
    sickDays,
    vacationDays,
    totalWorkingDays,
    oneWayDistanceKm: Number(profile.oneWayDistanceKm ?? 0),
    officeLocation: profile.officeLocation,
    ...taxSummary,
  })

  // @ts-ignore
  const buffer = await renderToBuffer(element)
  const uint8 = new Uint8Array(buffer)

  return new NextResponse(uint8, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="arbeitszeitnachweis-${year}.pdf"`,
    },
  })
}
