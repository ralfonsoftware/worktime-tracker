import { getProfile } from '@/actions/profile'
import ProfileForm from '@/components/forms/ProfileForm'

export default async function ProfilPage() {
  const profile = await getProfile()
  return (
    <div>
      <header className="p-4 pt-6">
        <h1 className="text-2xl font-bold">Profil</h1>
        <p className="text-gray-500 text-sm mt-1">Für Feiertagsberechnung und Entfernungspauschale</p>
      </header>
      <ProfileForm initialData={profile ? {
        ...profile,
        oneWayDistanceKm: profile.oneWayDistanceKm ? Number(profile.oneWayDistanceKm) : undefined,
      } : {}} />
    </div>
  )
}
