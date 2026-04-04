'use client'

import { useState } from 'react'
import { createOfficeVisit } from '@/actions/office-visits'
import { TransportMode } from '@prisma/client'

const TRANSPORT_LABELS: Record<TransportMode, string> = {
  OEFFENTLICH: '🚌 ÖPNV',
  MIETWAGEN: '🚗 Mietwagen',
  FAHRRAD: '🚲 Fahrrad',
  ZU_FUSS: '🚶 Zu Fuß',
  EIGENES_FAHRZEUG: '🚙 Eigenes Fahrzeug',
}

interface Props {
  defaultTransportModes: TransportMode[]
  onSuccess: () => void
}

export default function OfficeDayForm({ defaultTransportModes, onSuccess }: Props) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)
  const [transportModes, setTransportModes] = useState<TransportMode[]>(defaultTransportModes)
  const [costs, setCosts] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const toggleTransport = (mode: TransportMode) => {
    setTransportModes(prev =>
      prev.includes(mode) ? prev.filter(m => m !== mode) : [...prev, mode]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await createOfficeVisit({
        date: new Date(date),
        transportModes,
        costsEur: costs ? parseFloat(costs) : undefined,
        notes: notes || undefined,
      })
      onSuccess()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fehler'
      if (msg.startsWith('DUPLICATE:')) {
        setError('Für dieses Datum wurde bereits ein Bürotag eingetragen. Bitte im Verlauf bearbeiten.')
      } else {
        setError(msg)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Datum</label>
        <input type="date" className="w-full border rounded-lg px-3 py-2"
          value={date} onChange={e => setDate(e.target.value)} required />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Verkehrsmittel</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map(mode => (
            <button key={mode} type="button" onClick={() => toggleTransport(mode)}
              className={`rounded-full px-3 py-1.5 text-sm border transition-colors ${
                transportModes.includes(mode)
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'bg-white text-gray-700 border-gray-300'
              }`}>
              {TRANSPORT_LABELS[mode]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Kosten (optional)</label>
        <div className="flex items-center gap-2">
          <input type="number" step="0.01" min="0" placeholder="0,00"
            className="w-32 border rounded-lg px-3 py-2"
            value={costs} onChange={e => setCosts(e.target.value)} />
          <span className="text-gray-600">€</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notiz (optional)</label>
        <input className="w-full border rounded-lg px-3 py-2" placeholder="z.B. Tageskarte"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button type="submit" disabled={saving || transportModes.length === 0}
        className="w-full bg-blue-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Bürotag speichern'}
      </button>
    </form>
  )
}
