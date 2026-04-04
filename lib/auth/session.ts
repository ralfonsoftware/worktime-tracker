import { auth0 } from '@/lib/auth0'
import { redirect } from 'next/navigation'

export async function getRequiredSession() {
  const session = await auth0.getSession()
  if (!session?.user) redirect('/auth/login')
  return session
}

export async function getUserId(): Promise<string> {
  const session = await getRequiredSession()
  const sub = session.user.sub
  if (!sub) throw new Error('Auth0 session missing sub claim')
  return sub as string
}
