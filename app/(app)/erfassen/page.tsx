import { getProfile } from '@/actions/profile'
import { redirect } from 'next/navigation'
import ErfassenClient from './ErfassenClient'

export default async function ErfassenPage() {
  const profile = await getProfile()
  if (!profile) redirect('/profil')
  return <ErfassenClient defaultTransportModes={profile.defaultTransportModes} />
}
