const fmt = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })

interface Props {
  year: number
  officeDays: number
  homeOfficeDays: number
  sickDays: number
  vacationDays: number
  totalWorkingDays: number
  entfernungspauschale: number
  actualCosts: number
  recommendActualCosts: boolean
  homeOfficePauschale: number
  oneWayDistanceKm: number
}

export default function TaxSummary(props: Props) {
  return (
    <div className="space-y-4">
      <section className="bg-white rounded-xl p-4 space-y-2">
        <h2 className="font-semibold text-gray-900">Jahresübersicht {props.year}</h2>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <span className="text-gray-600">Arbeitstage gesamt</span><span className="font-mono text-right">{props.totalWorkingDays}</span>
          <span className="text-gray-600">davon Büro</span><span className="font-mono text-right">{props.officeDays}</span>
          <span className="text-gray-600">davon Homeoffice</span><span className="font-mono text-right">{props.homeOfficeDays}</span>
          <span className="text-gray-600">Urlaubstage</span><span className="font-mono text-right">{props.vacationDays}</span>
          <span className="text-gray-600">Kranktage</span><span className="font-mono text-right">{props.sickDays}</span>
        </div>
      </section>

      <section className="bg-white rounded-xl p-4 space-y-3">
        <h2 className="font-semibold text-gray-900">Werbungskosten Wege zur Arbeit</h2>
        <div className="text-sm space-y-2">
          <div className={`flex justify-between p-2 rounded-lg ${!props.recommendActualCosts ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
            <div>
              <div>Entfernungspauschale</div>
              <div className="text-xs text-gray-500">{props.officeDays} Tage × {props.oneWayDistanceKm} km × 2</div>
            </div>
            <span className="font-mono font-semibold">{fmt(props.entfernungspauschale)}</span>
          </div>
          <div className={`flex justify-between p-2 rounded-lg ${props.recommendActualCosts ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
            <div>
              <div>Tatsächliche Kosten</div>
              {props.recommendActualCosts && <div className="text-xs text-green-700 font-medium">→ Empfehlung</div>}
            </div>
            <span className="font-mono font-semibold">{fmt(props.actualCosts)}</span>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl p-4">
        <h2 className="font-semibold text-gray-900 mb-3">Homeoffice-Pauschale</h2>
        <div className="text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-gray-600">{Math.min(props.homeOfficeDays, 210)} Tage × 6 €</span>
            <span className="font-mono font-semibold">{fmt(props.homeOfficePauschale)}</span>
          </div>
          {props.homeOfficeDays > 210 && (
            <p className="text-xs text-gray-500">({props.homeOfficeDays} Tage erfasst, gekappt bei 210)</p>
          )}
        </div>
      </section>
    </div>
  )
}
