import { getRequiredSession } from '@/lib/auth/session'
import BottomNav from '@/components/nav/BottomNav'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await getRequiredSession() // redirects to login if not authenticated
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <main className="max-w-lg mx-auto">{children}</main>
      <BottomNav />
    </div>
  )
}
