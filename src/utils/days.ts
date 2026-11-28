import { plainText } from './dates'

export const WEEK_DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/** Reads "Lunes y jueves" back into day indexes, Monday first. */
export function parseDays(dia: string | null): number[] {
  const text = plainText(dia ?? '')
  return WEEK_DAYS.flatMap((day, i) => (text.includes(plainText(day)) ? [i] : []))
}

/** Writes day indexes as the student reads them: "Lunes, miércoles y viernes". */
export function formatDays(days: number[]): string {
  const names = [...days].sort((a, b) => a - b).map(i => WEEK_DAYS[i])
  const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : (names[0] ?? '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}
