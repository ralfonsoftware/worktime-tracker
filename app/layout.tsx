import type { Metadata } from 'next'
import { Auth0Provider } from '@auth0/nextjs-auth0/client'
import './globals.css'

export const metadata: Metadata = {
  title: 'Arbeitszeittracker',
  description: 'Steuerrelevante Arbeitszeiterfassung',
  manifest: '/manifest.json',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <Auth0Provider>{children}</Auth0Provider>
      </body>
    </html>
  )
}
