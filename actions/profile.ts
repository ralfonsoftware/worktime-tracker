'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { fetchDistanceKm } from '@/lib/calculations/distance'
import { Bundesland, TransportMode } from '@prisma/client'
import { revalidatePath } from 'next/cache'

export async function getProfile() {
  const userId = await getUserId()
  return prisma.profile.findUnique({ where: { userId } })
}

export interface ProfileInput {
  bundesland: Bundesland
  homeStreet: string
  homePostalCode: string
  homeCity: string
  officeLocation: string
  officeStreet: string
  officePostalCode: string
  officeCity: string
  oneWayDistanceKm?: number // if undefined, auto-calculate via ORS
  defaultTransportModes: TransportMode[]
}

export async function upsertProfile(input: ProfileInput) {
  const userId = await getUserId()

  let distanceKm = input.oneWayDistanceKm

  if (distanceKm === undefined) {
    try {
      distanceKm = await fetchDistanceKm(
        { street: input.homeStreet, postalCode: input.homePostalCode, city: input.homeCity },
        { street: input.officeStreet, postalCode: input.officePostalCode, city: input.officeCity }
      )
    } catch {
      // ORS unreachable → leave field empty, no error (spec §7)
      distanceKm = undefined
    }
  }

  await prisma.profile.upsert({
    where: { userId },
    create: { userId, ...input, oneWayDistanceKm: distanceKm },
    update: { ...input, oneWayDistanceKm: distanceKm },
  })

  revalidatePath('/profil')
  revalidatePath('/dashboard')
}
