'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import OfficeDayForm from '@/components/forms/OfficeDayForm'
import SickPeriodForm from '@/components/forms/SickPeriodForm'
import VacationPeriodForm from '@/components/forms/VacationPeriodForm'
import { TransportMode } from '@prisma/client'

type Tab = 'buero' | 'krank' | 'urlaub'

const TABS: { id: Tab; label: string }[] = [
  { id: 'buero', label: '🏢 Bürotag' },
  { id: 'krank', label: '🤒 Krank' },
  { id: 'urlaub', label: '🌴 Urlaub' },
]

export default function ErfassenClient({ defaultTransportModes }: { defaultTransportModes: TransportMode[] }) {
  const [activeTab, setActiveTab] = useState<Tab>('buero')
  const router = useRouter()

  const onSuccess = () => router.push('/dashboard')

  return (
    <div className="p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Erfassen</h1>
      </header>

      <div className="flex gap-2 mb-6">
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-700'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'buero' && <OfficeDayForm defaultTransportModes={defaultTransportModes} onSuccess={onSuccess} />}
      {activeTab === 'krank' && <SickPeriodForm onSuccess={onSuccess} />}
      {activeTab === 'urlaub' && <VacationPeriodForm onSuccess={onSuccess} />}
    </div>
  )
}
