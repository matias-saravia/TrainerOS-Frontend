import { describe, expect, it } from 'vitest'
import { dayTitle, toWorkouts, weekdayIndex, workoutLabel, workoutsByWeekday, type AssignedRoutine } from './workouts'

const block = (dia: number | null, exercises: number) => ({ dia, routine_block_exercises: [{ count: exercises }] })

const plan: AssignedRoutine = {
  id: 'p', nombre: 'Plan fuerza', dia: 'Lunes y miércoles', descripcion: '2 días · 5 ejercicios', por_dias: true,
  dias_titulos: { '0': 'Pecho y tríceps' },
  routine_blocks: [block(2, 2), block(0, 2), block(0, 1)],
}
const legacy: AssignedRoutine = {
  id: 'r', nombre: 'Movilidad', dia: 'Viernes', descripcion: 'Suave', por_dias: false, dias_titulos: {},
  routine_blocks: [block(null, 4)],
}

describe('toWorkouts', () => {
  it('opens a plan into its days, Monday first, with their exercises', () => {
    const [monday, wednesday] = toWorkouts([plan])
    expect(monday).toMatchObject({ key: 'p:0', dia: 0, title: 'Lunes: Pecho y tríceps', days: [0], exercises: 3 })
    expect(wednesday).toMatchObject({ key: 'p:2', dia: 2, title: 'Miércoles', days: [2], exercises: 2 })
  })

  it('keeps a routine without days as one workout', () => {
    expect(toWorkouts([legacy])).toEqual([
      { key: 'r', routineId: 'r', dia: null, routineName: 'Movilidad', title: 'Movilidad', days: [4], exercises: 4, descripcion: 'Suave' },
    ])
  })

  it('does not fail on routines that came without their blocks', () => {
    const bare = (r: AssignedRoutine) => ({ ...r, routine_blocks: undefined }) as unknown as AssignedRoutine
    expect(toWorkouts([bare(plan)])).toEqual([])
    expect(toWorkouts([bare(legacy)])).toMatchObject([{ key: 'r', exercises: 0 }])
  })
})

describe('workoutsByWeekday', () => {
  it('names each day by its title, or by the routine', () => {
    const week = workoutsByWeekday(toWorkouts([plan, legacy]))
    expect(week[0]).toEqual(['Pecho y tríceps'])
    expect(week[2]).toEqual(['Plan fuerza'])
    expect(week[4]).toEqual(['Movilidad'])
    expect(week[6]).toEqual([])
  })
})

describe('days', () => {
  it('titles a day with or without its title', () => {
    expect(dayTitle(5, { '5': '  ' })).toBe('Sábado')
    expect(dayTitle(5, null)).toBe('Sábado')
  })

  it('counts weekdays from Monday', () => {
    expect(weekdayIndex(new Date('2026-11-30T12:00:00'))).toBe(0)
    expect(weekdayIndex(new Date('2026-11-29T12:00:00'))).toBe(6)
  })
})

describe('workoutLabel', () => {
  const cardio: AssignedRoutine = {
    id: 'c', nombre: 'Plan cardio', dia: 'Lunes', descripcion: null, por_dias: true, dias_titulos: {},
    routine_blocks: [block(0, 3)],
  }

  it('names a plan day by its weekday', () => {
    const all = toWorkouts([plan, legacy])
    expect(all.map(w => workoutLabel(w, all))).toEqual(['Lunes', 'Miércoles', 'Movilidad'])
  })

  it('adds the plan when two plans train the same weekday', () => {
    const all = toWorkouts([plan, cardio])
    expect(all.map(w => workoutLabel(w, all))).toEqual(['Lunes · Plan fuerza', 'Miércoles', 'Lunes · Plan cardio'])
  })

  it('counts no exercises for blocks that came without their count', () => {
    const bare = { ...legacy, routine_blocks: [{ dia: null }] } as unknown as AssignedRoutine
    expect(toWorkouts([bare])).toMatchObject([{ exercises: 0 }])
  })
})
