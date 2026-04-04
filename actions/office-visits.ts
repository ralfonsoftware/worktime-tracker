'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { TransportMode } from '@prisma/client'
import { revalidatePath } from 'next/cache'

export interface OfficeVisitInput {
  date: Date
  transportModes: TransportMode[]
  costsEur?: number
  notes?: string
}

export async function listOfficeVisits(year: number) {
  const userId = await getUserId()
  return prisma.officeVisit.findMany({
    where: {
      userId,
      date: { gte: new Date(year, 0, 1), lte: new Date(year, 11, 31) },
    },
    orderBy: { date: 'desc' },
  })
}

export async function createOfficeVisit(input: OfficeVisitInput) {
  const userId = await getUserId()

  // Check for duplicate date
  const existing = await prisma.officeVisit.findUnique({
    where: { userId_date: { userId, date: input.date } },
  })
  if (existing) {
    throw new Error(`DUPLICATE:${existing.id}`)
    // Caller can parse DUPLICATE: prefix to offer edit flow
  }

  await prisma.officeVisit.create({
    data: { userId, ...input, costsEur: input.costsEur ?? null },
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function updateOfficeVisit(id: string, input: Partial<OfficeVisitInput>) {
  const userId = await getUserId()
  await prisma.officeVisit.updateMany({
    where: { id, userId }, // userId check prevents accessing other users' data
    data: input,
  })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function deleteOfficeVisit(id: string) {
  const userId = await getUserId()
  await prisma.officeVisit.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function getTotalOfficeCosts(year: number): Promise<number> {
  const userId = await getUserId()
  const visits = await prisma.officeVisit.findMany({
    where: {
      userId,
      date: { gte: new Date(year, 0, 1), lte: new Date(year, 11, 31) },
      costsEur: { not: null },
    },
    select: { costsEur: true },
  })
  return visits.reduce((sum, v) => sum + Number(v.costsEur ?? 0), 0)
}
