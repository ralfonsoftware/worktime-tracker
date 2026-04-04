import { auth0 } from '@/lib/auth0'
import { redirect } from 'next/navigation'

export async function getRequiredSession() {
  const session = await auth0.getSession()
  if (!session?.user) redirect('/auth/login')
  return session
}

export async function getUserId(): Promise<string> {
  const session = await getRequiredSession()
  return session.user.sub as string
}
