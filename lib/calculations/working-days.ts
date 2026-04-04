import { getHolidays, isHoliday } from './holidays'

export function isWorkingDay(date: Date, holidays: Date[]): boolean {
  const day = date.getDay()
  if (day === 0 || day === 6) return false // Sunday or Saturday
  return !isHoliday(date, holidays)
}

export function countWorkingDays(start: Date, end: Date, holidays: Date[]): number {
  let count = 0
  const current = new Date(start)
  while (current <= end) {
    if (isWorkingDay(current, holidays)) count++
    current.setDate(current.getDate() + 1)
  }
  return count
}

export function getTotalWorkingDays(year: number, bundesland: string): number {
  const holidays = getHolidays(year, bundesland)
  return countWorkingDays(new Date(year, 0, 1), new Date(year, 11, 31), holidays)
}
