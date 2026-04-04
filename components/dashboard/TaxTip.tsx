interface Props {
  entfernungspauschale: number
  actualCosts: number
  homeOfficePauschale: number
}

export default function TaxTip({ entfernungspauschale, actualCosts, homeOfficePauschale }: Props) {
  const recommendActual = actualCosts > entfernungspauschale
  const fmt = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
      <h3 className="font-semibold text-amber-900 mb-2">💡 Steuer-Tipp</h3>
      <div className="text-sm space-y-1">
        <div className="flex justify-between">
          <span>Entfernungspauschale</span>
          <span className="font-mono">{fmt(entfernungspauschale)}</span>
        </div>
        <div className="flex justify-between">
          <span>Tatsächliche Kosten</span>
          <span className="font-mono">{fmt(actualCosts)}</span>
        </div>
        <div className={`mt-2 font-semibold ${recommendActual ? 'text-green-700' : 'text-gray-700'}`}>
          → {recommendActual ? 'Tatsächliche Kosten eintragen' : 'Entfernungspauschale günstiger'}
        </div>
        <div className="mt-2 pt-2 border-t border-amber-200 flex justify-between">
          <span>Homeoffice-Pauschale</span>
          <span className="font-mono font-semibold">{fmt(homeOfficePauschale)}</span>
        </div>
      </div>
    </div>
  )
}
