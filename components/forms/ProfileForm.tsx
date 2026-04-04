'use client'

import { useState } from 'react'
import { upsertProfile } from '@/actions/profile'
import type { ProfileInput } from '@/actions/profile'
import { Bundesland, TransportMode } from '@prisma/client'

const BUNDESLAND_LABELS: Record<Bundesland, string> = {
  BB: 'Brandenburg', BE: 'Berlin', BW: 'Baden-Württemberg', BY: 'Bayern',
  HB: 'Bremen', HE: 'Hessen', HH: 'Hamburg', MV: 'Mecklenburg-Vorpommern',
  NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz',
  SH: 'Schleswig-Holstein', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt',
  TH: 'Thüringen',
}

const TRANSPORT_LABELS: Record<TransportMode, string> = {
  OEFFENTLICH: '🚌 ÖPNV',
  MIETWAGEN: '🚗 Mietwagen',
  FAHRRAD: '🚲 Fahrrad',
  ZU_FUSS: '🚶 Zu Fuß',
  EIGENES_FAHRZEUG: '🚙 Eigenes Fahrzeug',
}

interface Props {
  initialData: Partial<ProfileInput> & { oneWayDistanceKm?: number }
}

export default function ProfileForm({ initialData }: Props) {
  const [form, setForm] = useState<Partial<ProfileInput>>(initialData)
  const [manualDistance, setManualDistance] = useState(!!initialData.oneWayDistanceKm)
  const [distanceKm, setDistanceKm] = useState(initialData.oneWayDistanceKm?.toString() ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const toggleTransport = (mode: TransportMode) => {
    const current = form.defaultTransportModes ?? []
    setForm(f => ({
      ...f,
      defaultTransportModes: current.includes(mode)
        ? current.filter(m => m !== mode)
        : [...current, mode],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await upsertProfile({
        ...(form as ProfileInput),
        oneWayDistanceKm: manualDistance ? parseFloat(distanceKm) : undefined,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      <section>
        <h2 className="text-lg font-semibold mb-3">Privatadresse</h2>
        <div className="space-y-2">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Straße und Hausnummer"
            value={form.homeStreet ?? ''} onChange={e => setForm(f => ({ ...f, homeStreet: e.target.value }))} required />
          <div className="flex gap-2">
            <input className="w-28 border rounded-lg px-3 py-2" placeholder="PLZ"
              value={form.homePostalCode ?? ''} onChange={e => setForm(f => ({ ...f, homePostalCode: e.target.value }))} required />
            <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Ort"
              value={form.homeCity ?? ''} onChange={e => setForm(f => ({ ...f, homeCity: e.target.value }))} required />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Büro</h2>
        <div className="space-y-2">
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Bezeichnung (z.B. Hauptbüro)"
            value={form.officeLocation ?? ''} onChange={e => setForm(f => ({ ...f, officeLocation: e.target.value }))} required />
          <input className="w-full border rounded-lg px-3 py-2" placeholder="Straße und Hausnummer"
            value={form.officeStreet ?? ''} onChange={e => setForm(f => ({ ...f, officeStreet: e.target.value }))} required />
          <div className="flex gap-2">
            <input className="w-28 border rounded-lg px-3 py-2" placeholder="PLZ"
              value={form.officePostalCode ?? ''} onChange={e => setForm(f => ({ ...f, officePostalCode: e.target.value }))} required />
            <input className="flex-1 border rounded-lg px-3 py-2" placeholder="Ort"
              value={form.officeCity ?? ''} onChange={e => setForm(f => ({ ...f, officeCity: e.target.value }))} required />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Entfernung (einfacher Weg)</h2>
        <label className="flex items-center gap-2 mb-2 text-sm">
          <input type="checkbox" checked={manualDistance} onChange={e => setManualDistance(e.target.checked)} />
          Manuell eingeben
        </label>
        {manualDistance ? (
          <div className="flex items-center gap-2">
            <input type="number" step="0.1" min="0" className="w-28 border rounded-lg px-3 py-2"
              value={distanceKm} onChange={e => setDistanceKm(e.target.value)} required />
            <span className="text-gray-600">km</span>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Wird automatisch beim Speichern berechnet</p>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Bundesland</h2>
        <select className="w-full border rounded-lg px-3 py-2"
          value={form.bundesland ?? ''} onChange={e => setForm(f => ({ ...f, bundesland: e.target.value as Bundesland }))} required>
          <option value="">Bitte wählen</option>
          {Object.entries(BUNDESLAND_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Standard-Verkehrsmittel</h2>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRANSPORT_LABELS) as TransportMode[]).map(mode => {
            const selected = (form.defaultTransportModes ?? []).includes(mode)
            return (
              <button key={mode} type="button"
                onClick={() => toggleTransport(mode)}
                className={`rounded-full px-4 py-1.5 text-sm border transition-colors ${selected ? 'bg-blue-500 text-white border-blue-500' : 'bg-white text-gray-700 border-gray-300'}`}>
                {TRANSPORT_LABELS[mode]}
              </button>
            )
          })}
        </div>
      </section>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button type="submit" disabled={saving}
        className="w-full bg-blue-500 text-white rounded-xl py-3 font-semibold disabled:opacity-50">
        {saving ? 'Speichern…' : 'Profil speichern'}
      </button>
    </form>
  )
}
