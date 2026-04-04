import Holidays from 'date-holidays'

// Map our Bundesland enum values to date-holidays state codes
const BUNDESLAND_MAP: Record<string, string> = {
  BB: 'BB', BE: 'BE', BW: 'BW', BY: 'BY', HB: 'HB',
  HE: 'HE', HH: 'HH', MV: 'MV', NI: 'NI', NW: 'NW',
  RP: 'RP', SH: 'SH', SL: 'SL', SN: 'SN', ST: 'ST', TH: 'TH',
}

export function getHolidays(year: number, bundesland: string): Date[] {
  const hd = new Holidays('DE', BUNDESLAND_MAP[bundesland])
  return hd
    .getHolidays(year)
    .filter(h => h.type === 'public')
    .map(h => new Date(h.date.slice(0, 10)))
}

export function isHoliday(date: Date, holidays: Date[]): boolean {
  const dateStr = date.toISOString().slice(0, 10)
  return holidays.some(h => h.toISOString().slice(0, 10) === dateStr)
}
