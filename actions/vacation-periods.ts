'use server'

import { prisma } from '@/lib/db/prisma'
import { getUserId } from '@/lib/auth/session'
import { getProfile } from '@/actions/profile'
import { getHolidays } from '@/lib/calculations/holidays'
import { countWorkingDays } from '@/lib/calculations/working-days'
import { detectOverlapWithSick } from '@/actions/sick-periods'
import { revalidatePath } from 'next/cache'

interface DateRange {
  startDate: Date
  endDate: Date
}

const DE_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
}

function formatDate(date: Date): string {
  return date.toLocaleDateString('de-DE', DE_DATE_FORMAT)
}

export function buildOverlapErrorMessage(sickPeriods: DateRange[]): string {
  const ranges = sickPeriods
    .map(s => `${formatDate(s.startDate)} – ${formatDate(s.endDate)}`)
    .join(', ')
  return `Überlappung mit Krankmeldung: ${ranges}. Bitte passe den Zeitraum an.`
}

export interface VacationInput {
  startDate: Date
  endDate: Date
  notes?: string
}

export async function listVacationPeriods(year: number) {
  const userId = await getUserId()
  return prisma.vacationPeriod.findMany({
    where: {
      userId,
      startDate: { gte: new Date(year, 0, 1) },
      endDate: { lte: new Date(year, 11, 31) },
    },
    orderBy: { startDate: 'desc' },
  })
}

export async function createVacationPeriod(input: VacationInput) {
  const userId = await getUserId()
  const profile = await getProfile()
  if (!profile) throw new Error('Bitte zuerst das Profil ausfüllen.')

  // Check for overlap with existing sick periods → hard block (§9 BUrlG)
  const existingSick = await prisma.sickPeriod.findMany({ where: { userId } })
  const sickOverlaps = detectOverlapWithSick(existingSick, input)
  if (sickOverlaps.length > 0) {
    throw new Error(buildOverlapErrorMessage(sickOverlaps))
  }

  // Check for overlap with existing vacation periods → hard block
  const existingVacations = await prisma.vacationPeriod.findMany({ where: { userId } })
  const vacationOverlaps = existingVacations.filter(
    v => v.startDate <= input.endDate && v.endDate >= input.startDate
  )
  if (vacationOverlaps.length > 0) {
    const ranges = vacationOverlaps
      .map(v => `${formatDate(v.startDate)} – ${formatDate(v.endDate)}`)
      .join(', ')
    throw new Error(`Überlappung mit vorhandenem Urlaub: ${ranges}`)
  }

  const holidays = getHolidays(input.startDate.getFullYear(), profile.bundesland)
  const workingDays = countWorkingDays(input.startDate, input.endDate, holidays)

  await prisma.vacationPeriod.create({
    data: { userId, ...input, workingDays, notes: input.notes ?? null },
  })

  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}

export async function deleteVacationPeriod(id: string) {
  const userId = await getUserId()
  await prisma.vacationPeriod.deleteMany({ where: { id, userId } })
  revalidatePath('/dashboard')
  revalidatePath('/verlauf')
}
