'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { getProfile } from '@/actions/profile'
import { getHolidays } from '@/lib/calculations/holidays'
import { countWorkingDays } from '@/lib/calculations/working-days'
import { revalidatePath } from 'next/cache'

interface DateRange {
  startDate: Date
  endDate: Date
}

export function detectOverlapWithVacation(vacations: DateRange[], sick: DateRange): DateRange[] {
  return vacations.filter(
    v => v.startDate <= sick.endDate && v.endDate >= sick.startDate
  )
}

export function detectOverlapWithSick(sickPeriods: DateRange[], range: DateRange): DateRange[] {
  return sickPeriods.filter(
    s => s.startDate <= range.endDate && s.endDate >= range.startDate
  )
}

export interface SickPeriodInput {
  startDate: Date
  endDate: Date
  notes?: string
}

export async function listSickPeriods(year: number) {
  const userId = await getUserId()
  return prisma.sickPeriod.findMany({
    where: {
      userId,
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) },
    },
    orderBy: { startDate: 'desc' },
  })
}

export async function createSickPeriod(
  input: SickPeriodInput,
  cancelOverlappingVacations: boolean
): Promise<{ cancelledVacationIds: string[]; overlappingVacations: { id: string; startDate: Date; endDate: Date }[] }> {
  const userId = await getUserId()
  const profile = await getProfile()
  if (!profile) throw new Error('Bitte zuerst das Profil ausfüllen.')

  // Check for overlapping sick periods (sick-on-sick → hard error)
  const existingSick = await prisma.sickPeriod.findMany({ where: { userId } })
  const sickOverlaps = detectOverlapWithSick(existingSick, input)
  if (sickOverlaps.length > 0) {
    const ranges = sickOverlaps.map(s =>
      `${s.startDate.toLocaleDateString('de-DE')} – ${s.endDate.toLocaleDateString('de-DE')}`
    ).join(', ')
    throw new Error(`Überlappung mit vorhandener Krankmeldung: ${ranges}`)
  }

  // Check for overlapping vacations (sick takes priority → dialog to cancel)
  const existingVacations = await prisma.vacationPeriod.findMany({ where: { userId } })
  const overlappingVacations = detectOverlapWithVacation(existingVacations, input)

  if (overlappingVacations.length > 0 && !cancelOverlappingVacations) {
    // Return overlapping vacations for client to confirm cancellation
    return { cancelledVacationIds: [], overlappingVacations }
  }

  const holidays = getHolidays(input.startDate.getFullYear(), profile.bundesland)
  const workingDays = countWorkingDays(input.startDate, input.endDate, holidays)

  const cancelledVacationIds: string[] = []

  await prisma.$transaction(async (tx) => {
    if (cancelOverlappingVacations && overlappingVacations.length > 0) {
      const ids = overlappingVacations.map(v => (v as { id: string }).id)
      await tx.vacationPeriod.deleteMany({ where: { id: { in: ids }, userId } })
      cancelledVacationIds.push(...ids)
    }
    await tx.sickPeriod.create({
      data: { userId, ...input, workingDays, notes: input.notes ?? null },
    })
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
  return { cancelledVacationIds, overlappingVacations: [] }
}

export async function deleteSickPeriod(id: string) {
  const userId = await getUserId()
  await prisma.sickPeriod.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}
