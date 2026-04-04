'use client'

import { useState } from 'react'
import { createVacationPeriod } from '@/actions/vacation-periods'

interface Props { onSuccess: () => void }

export default function VacationPeriodForm({ onSuccess }: Props) {
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createVacationPeriod({
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        notes: notes || undefined,
      })
      onSuccess()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Sommerurlaub"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>
      {error && <p className="text-red-500 text-sm">{error}</p>}
      <button type="submit" disabled={saving}
        className="w-full bg-green-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Urlaub speichern'}
      </button>
    </form>
  )
}
