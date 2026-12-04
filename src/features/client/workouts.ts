import { parseDays, WEEK_DAYS } from '../../utils/days'

/** A routine as the student's home reads it: its days and, in a plan, the blocks of each. */
export interface AssignedRoutine {
  id: string
  nombre: string
  dia: string | null
  descripcion: string | null
  por_dias: boolean
  dias_titulos: unknown
  routine_blocks: { dia: number | null; routine_block_exercises: { count: number }[] }[]
}

/**
 * One thing the student trains: a routine without days, or one day of a weekly
 * plan. Starting it opens a session of that routine and that day.
 */
export interface Workout {
  key: string
  routineId: string
  /** Day of the plan (0 = Monday), or null for a routine without days */
  dia: number | null
  /** The routine name; in a plan, the plan */
  routineName: string
  /** What the student reads: "Lunes: Pecho y tríceps", or the routine name */
  title: string
  /** Weekdays it is trained on, Monday first */
  days: number[]
  exercises: number
  descripcion: string | null
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** "Lunes: Pecho y tríceps", or "Lunes" when the day has no title. */
export function dayTitle(dia: number, titles: unknown): string {
  const title = typeof titles === 'object' && titles ? (titles as Record<string, unknown>)[String(dia)] : null
  const text = typeof title === 'string' ? title.trim() : ''
  return text ? `${capitalize(WEEK_DAYS[dia])}: ${text}` : capitalize(WEEK_DAYS[dia])
}

// Blocks or their counts can be missing if a routine comes without them; count none rather than fail
const count = (blocks: AssignedRoutine['routine_blocks'] | undefined) =>
  (blocks ?? []).reduce((total, b) => total + (b.routine_block_exercises?.[0]?.count ?? 0), 0)

/** Every workout of the assigned routines: plans open into their days, Monday first. */
export function toWorkouts(routines: AssignedRoutine[]): Workout[] {
  return routines.flatMap((r): Workout[] => {
    if (!r.por_dias) {
      return [{
        key: r.id,
        routineId: r.id,
        dia: null,
        routineName: r.nombre,
        title: r.nombre,
        days: parseDays(r.dia),
        exercises: count(r.routine_blocks),
        descripcion: r.descripcion,
      }]
    }
    const planDays = [...new Set((r.routine_blocks ?? []).flatMap(b => (b.dia == null ? [] : [b.dia])))].sort((a, b) => a - b)
    return planDays.map(d => ({
      key: `${r.id}:${d}`,
      routineId: r.id,
      dia: d,
      routineName: r.nombre,
      title: dayTitle(d, r.dias_titulos),
      days: [d],
      exercises: count(r.routine_blocks.filter(b => b.dia === d)),
      descripcion: null,
    }))
  })
}

/** Monday-first index of a date's weekday: Monday 0 … Sunday 6. */
export const weekdayIndex = (date: Date) => (date.getDay() + 6) % 7

/** Titles of the workouts planned for each weekday, Monday first. */
export function workoutsByWeekday(workouts: Workout[]): string[][] {
  const week: string[][] = Array.from({ length: 7 }, () => [])
  for (const w of workouts) {
    // A plan day is named by its title, without the weekday; with no title, by the plan
    const name = w.dia == null ? w.title : w.title.includes(':') ? w.title.slice(w.title.indexOf(':') + 1).trim() : w.routineName
    for (const d of w.days) week[d].push(name)
  }
  return week
}

/**
 * A short name for a workout on a button: the weekday of a plan day ("Lunes"),
 * or the routine. When another plan trains that weekday too, the plan's name
 * tells them apart ("Lunes · Plan fuerza").
 */
export function workoutLabel(workout: Workout, all: Workout[]): string {
  if (workout.dia == null) return workout.title
  const day = capitalize(WEEK_DAYS[workout.dia])
  const shared = all.some(w => w.dia === workout.dia && w.routineId !== workout.routineId)
  return shared ? `${day} · ${workout.routineName}` : day
}
