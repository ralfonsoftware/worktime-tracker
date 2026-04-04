'use client'

import { useState } from 'react'
import { deleteOfficeVisit } from '@/actions/office-visits'
import { deleteSickPeriod } from '@/actions/sick-periods'
import { deleteVacationPeriod } from '@/actions/vacation-periods'
import { useRouter } from 'next/navigation'

type Entry =
  | { type: 'office'; id: string; date: Date; transportModes: string[]; costsEur: number | null; notes: string | null }
  | { type: 'sick'; id: string; startDate: Date; endDate: Date; workingDays: number; notes: string | null }
  | { type: 'vacation'; id: string; startDate: Date; endDate: Date; workingDays: number; notes: string | null }

const fmt = (d: Date) => new Date(d).toLocaleDateString('de-DE')

function EntryRow({ entry, onDelete }: { entry: Entry; onDelete: () => void }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    if (!confirm('Eintrag löschen?')) return
    setDeleting(true)
    if (entry.type === 'office') await deleteOfficeVisit(entry.id)
    if (entry.type === 'sick') await deleteSickPeriod(entry.id)
    if (entry.type === 'vacation') await deleteVacationPeriod(entry.id)
    onDelete()
  }

  return (
    <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0">
      <div className="flex-1">
        {entry.type === 'office' && (
          <>
            <div className="font-medium">🏢 Bürotag — {fmt(entry.date)}</div>
            <div className="text-sm text-gray-500">{entry.transportModes.join(', ')}{entry.costsEur ? ` · ${Number(entry.costsEur).toFixed(2)} €` : ''}</div>
          </>
        )}
        {entry.type === 'sick' && (
          <>
            <div className="font-medium">🤒 Krank — {fmt(entry.startDate)} – {fmt(entry.endDate)}</div>
            <div className="text-sm text-gray-500">{entry.workingDays} Arbeitstage{entry.notes ? ` · ${entry.notes}` : ''}</div>
          </>
        )}
        {entry.type === 'vacation' && (
          <>
            <div className="font-medium">🌴 Urlaub — {fmt(entry.startDate)} – {fmt(entry.endDate)}</div>
            <div className="text-sm text-gray-500">{entry.workingDays} Arbeitstage{entry.notes ? ` · ${entry.notes}` : ''}</div>
          </>
        )}
      </div>
      <button onClick={handleDelete} disabled={deleting} className="text-gray-400 hover:text-red-500 ml-3 text-sm">
        {deleting ? '…' : 'Löschen'}
      </button>
    </div>
  )
}

export default function EntryList({ entries }: { entries: Entry[] }) {
  const router = useRouter()
  const [list, setList] = useState(entries)

  const remove = (id: string) => {
    setList(l => l.filter(e => e.id !== id))
    router.refresh()
  }

  if (list.length === 0) {
    return <p className="text-gray-500 text-center py-12">Noch keine Einträge für dieses Jahr.</p>
  }

  return (
    <div className="bg-white rounded-xl divide-y divide-gray-100">
      {list.map(e => <EntryRow key={e.id} entry={e} onDelete={() => remove(e.id)} />)}
    </div>
  )
}
