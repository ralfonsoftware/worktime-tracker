import { getProfile } from '@/actions/profile'
import { listOfficeVisits, getTotalOfficeCosts } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import { getTotalWorkingDays } from '@/lib/calculations/working-days'
import { calcTaxSummary } from '@/lib/calculations/tax'
import StatsGrid from '@/components/dashboard/StatsGrid'
import TaxTip from '@/components/dashboard/TaxTip'
import Link from 'next/link'

export default async function DashboardPage() {
  const year = new Date().getFullYear()
  const profile = await getProfile()

  if (!profile) {
    return (
      <div className="p-4 pt-6">
        <h1 className="text-2xl font-bold mb-4">Willkommen</h1>
        <p className="text-gray-600 mb-4">Bitte zunächst das Profil ausfüllen.</p>
        <Link href="/profil" className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
          Profil einrichten
        </Link>
      </div>
    )
  }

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

  const stats = [
    { label: 'Bürotage', value: officeDays, color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { label: 'Homeoffice', value: homeOfficeDays, color: 'text-purple-600', bgColor: 'bg-purple-50' },
    { label: 'Urlaubstage', value: vacationDays, color: 'text-green-600', bgColor: 'bg-green-50' },
    { label: 'Kranktage', value: sickDays, color: 'text-red-600', bgColor: 'bg-red-50' },
  ]

  return (
    <div className="p-4 pt-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <span className="text-gray-500 text-sm">{year} · {totalWorkingDays} Arbeitstage</span>
      </div>

      <StatsGrid stats={stats} />
      <TaxTip
        entfernungspauschale={taxSummary.entfernungspauschale}
        actualCosts={taxSummary.actualCosts}
        homeOfficePauschale={taxSummary.homeOfficePauschale}
      />

      <Link href="/erfassen"
        className="block bg-blue-500 text-white text-center rounded-xl py-3 font-semibold">
        + Bürotag eintragen
      </Link>
    </div>
  )
}
