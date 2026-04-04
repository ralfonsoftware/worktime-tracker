'use client'

import { useState } from 'react'
import { createSickPeriod } from '@/actions/sick-periods'

interface Props { onSuccess: () => void }

export default function SickPeriodForm({ onSuccess }: Props) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [pendingOverlap, setPendingOverlap] = useState<{ id: string; startDate: Date; endDate: Date }[]>([])

  const submit = async (cancelVacations: boolean) => {
    setSaving(true)
    setError(null)
    try {
      const result = await createSickPeriod(
        { startDate: new Date(startDate), endDate: new Date(endDate), notes: notes || undefined },
        cancelVacations
      )
      if (result.overlappingVacations.length > 0) {
        setPendingOverlap(result.overlappingVacations)
      } else {
        onSuccess()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler')
    } finally {
      setSaving(false)
    }
  }

  if (pendingOverlap.length > 0) {
    const ranges = pendingOverlap.map(v =>
      `${new Date(v.startDate).toLocaleDateString('de-DE')} – ${new Date(v.endDate).toLocaleDateString('de-DE')}`
    ).join(', ')
    return (
      <div className="space-y-4">
        <p className="text-sm">Du hast Urlaub eingetragen für: <strong>{ranges}</strong></p>
        <p className="text-sm">Soll dieser für die Krankheitstage automatisch storniert werden?</p>
        <div className="flex gap-3">
          <button onClick={() => submit(true)} className="flex-1 bg-blue-500 text-white rounded-xl py-3 font-semibold">
            Ja, stornieren
          </button>
          <button onClick={() => setPendingOverlap([])} className="flex-1 border rounded-xl py-3">
            Nein, abbrechen
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={e => { e.preventDefault(); submit(false) }} className="space-y-4">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Von</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={startDate} onChange={e => setStartDate(e.target.value)} required />
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Bis</label>
          <input type="date" className="w-full border rounded-lg px-3 py-2"
            value={endDate} min={startDate} onChange={e => setEndDate(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notiz (optional)</label>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Erkältung"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button type="submit" disabled={saving}
        className="w-full bg-red-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Krankmeldung speichern'}
      </button>
    </form>
  )
}
