import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import TaxSummary from '@/components/steuer/TaxSummary'
import { redirect } from 'next/navigation'

export default async function SteuerPage() {
  const year = new Date().getFullYear()
  const profile = await getProfile()
  if (!profile) redirect('/profil')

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

  return (
    <div className="p-4 pt-6 space-y-4">
      <h1 className="text-2xl font-bold">Steuerauswertung {year}</h1>

      <TaxSummary
        year={year}
        officeDays={officeDays}
        homeOfficeDays={homeOfficeDays}
        sickDays={sickDays}
        vacationDays={vacationDays}
        totalWorkingDays={totalWorkingDays}
        oneWayDistanceKm={Number(profile.oneWayDistanceKm ?? 0)}
        {...taxSummary}
      />

      <a href="/steuer/pdf"
        className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
        PDF exportieren
      </a>
    </div>
  )
}
