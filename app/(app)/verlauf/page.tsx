import { listOfficeVisits } from '@/actions/office-visits'
import { listSickPeriods } from '@/actions/sick-periods'
import { listVacationPeriods } from '@/actions/vacation-periods'
import EntryList from '@/components/verlauf/EntryList'

export default async function VerlaufPage() {
  const year = new Date().getFullYear()

  const [officeVisits, sickPeriods, vacationPeriods] = await Promise.all([
    listOfficeVisits(year),
    listSickPeriods(year),
    listVacationPeriods(year),
  ])

  const entries = [
    ...officeVisits.map(v => ({
      type: 'office' as const,
      id: v.id,
      date: v.date,
      transportModes: v.transportModes as string[],
      costsEur: v.costsEur !== null ? Number(v.costsEur) : null,
      notes: v.notes,
    })),
    ...sickPeriods.map(p => ({ type: 'sick' as const, id: p.id, startDate: p.startDate, endDate: p.endDate, workingDays: p.workingDays, notes: p.notes })),
    ...vacationPeriods.map(p => ({ type: 'vacation' as const, id: p.id, startDate: p.startDate, endDate: p.endDate, workingDays: p.workingDays, notes: p.notes })),
  ].sort((a, b) => {
    const dateA = 'date' in a ? a.date : a.startDate
    const dateB = 'date' in b ? b.date : b.startDate
    return new Date(dateB).getTime() - new Date(dateA).getTime()
  })

  return (
    <div className="p-4 pt-6">
      <h1 className="text-2xl font-bold mb-4">Verlauf {year}</h1>
      <EntryList entries={entries} />
    </div>
  )
}
