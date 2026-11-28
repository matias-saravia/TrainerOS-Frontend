import { dayKey, fromKey } from '../../utils/dates'
import { parseDays } from '../../utils/days'

export interface WeightEntry {
  exercise_id: string
  kg: number
  fecha: string
  session_id?: string | null
  exercises?: { nombre: string } | null
}

export interface PersonalBest {
  exerciseId: string
  nombre: string
  kg: number
  fecha: string
}

/** The heaviest set of each exercise, heaviest-recent first; the first day it was lifted wins a tie. */
export function personalBests(entries: WeightEntry[]): PersonalBest[] {
  const best = new Map<string, PersonalBest>()
  for (const e of entries) {
    const kg = Number(e.kg)
    if (!(kg > 0)) continue
    const current = best.get(e.exercise_id)
    if (!current || kg > current.kg || (kg === current.kg && e.fecha < current.fecha)) {
      best.set(e.exercise_id, { exerciseId: e.exercise_id, nombre: e.exercises?.nombre ?? 'Ejercicio', kg, fecha: e.fecha })
    }
  }
  return [...best.values()].sort((a, b) => b.fecha.localeCompare(a.fecha) || a.nombre.localeCompare(b.nombre))
}

/** The best weight of each exercise before the given session, to spot a new record. */
export function bestsBefore(entries: WeightEntry[], sessionId: string): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of entries) {
    const kg = Number(e.kg)
    if (e.session_id === sessionId || !(kg > 0)) continue
    out[e.exercise_id] = Math.max(out[e.exercise_id] ?? 0, kg)
  }
  return out
}

/** Monday of the week a date is in, as YYYY-MM-DD. */
export function mondayOf(date: Date): string {
  const d = new Date(date)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return dayKey(d)
}

/**
 * Weeks in a row with at least one training day, ending this week. This week
 * counts once it has a session; until then the streak runs to last week, so it
 * does not drop to zero every Monday.
 */
export function weekStreak(trainedDays: string[], today = new Date()): number {
  const weeks = new Set(trainedDays.map(key => mondayOf(fromKey(key))))
  const cursor = fromKey(mondayOf(today))
  if (!weeks.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 7)
  let streak = 0
  while (weeks.has(dayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 7)
  }
  return streak
}

/** Names of the routines planned for each weekday, Monday first, from each routine's days. */
export function routinesByWeekday(routines: { nombre: string; dia: string | null }[]): string[][] {
  const week: string[][] = Array.from({ length: 7 }, () => [])
  for (const r of routines) {
    for (const day of parseDays(r.dia)) week[day].push(r.nombre)
  }
  return week
}

/** Change between the first and the last weight of a log, in kg (rounded to 0.1). */
export function weightChange(log: { kg: number }[]): number | null {
  if (log.length < 2) return null
  return Math.round((Number(log[log.length - 1].kg) - Number(log[0].kg)) * 10) / 10
}
