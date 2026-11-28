import { describe, expect, it } from 'vitest'
import { dayTitle, toWorkouts, weekdayIndex, workoutsByWeekday, type AssignedRoutine } from './workouts'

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
