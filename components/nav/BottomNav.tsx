'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/verlauf', icon: '📅', label: 'Verlauf' },
  { href: '/erfassen', icon: '+', label: 'Erfassen', primary: true },
  { href: '/steuer', icon: '📄', label: 'Steuer' },
  { href: '/profil', icon: '⚙️', label: 'Profil' },
]

export default function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-200 flex items-center justify-around px-2 max-w-lg mx-auto">
      {TABS.map(tab => {
        const active = pathname.startsWith(tab.href)
        return (
          <Link key={tab.href} href={tab.href} className="flex flex-col items-center gap-0.5 text-xs">
            {tab.primary ? (
              <span className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-500 text-white text-2xl font-light mb-1">
                {tab.icon}
              </span>
            ) : (
              <span className="text-xl">{tab.icon}</span>
            )}
            <span className={active && !tab.primary ? 'text-blue-500 font-semibold' : 'text-gray-500'}>
              {tab.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}
