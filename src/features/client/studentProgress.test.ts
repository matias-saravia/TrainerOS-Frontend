import { describe, expect, it } from 'vitest'
import { bestsBefore, mondayOf, personalBests, routinesByWeekday, weekStreak, weightChange } from './studentProgress'
import { ageFrom, parseDecimal, validateSignup, EMPTY_SIGNUP } from '../auth/signup'

const e = (exercise_id: string, kg: number, fecha: string, session_id = 's') => ({
  exercise_id, kg, fecha, session_id, exercises: { nombre: exercise_id === 'a' ? 'Press' : 'Sentadilla' },
})

describe('personalBests', () => {
  it('keeps the heaviest set of each exercise, the first day it was reached', () => {
    const bests = personalBests([e('a', 50, '2026-10-01'), e('a', 55, '2026-10-08'), e('a', 55, '2026-10-15'), e('b', 80, '2026-10-20'), e('b', 0, '2026-10-21')])
    expect(bests).toEqual([
      { exerciseId: 'b', nombre: 'Sentadilla', kg: 80, fecha: '2026-10-20' },
      { exerciseId: 'a', nombre: 'Press', kg: 55, fecha: '2026-10-08' },
    ])
  })
})

describe('bestsBefore', () => {
  it('leaves out the session in course', () => {
    expect(bestsBefore([e('a', 50, '2026-10-01', 'old'), e('a', 60, '2026-10-08', 'now')], 'now')).toEqual({ a: 50 })
  })
})

describe('weekStreak', () => {
  // Thursday 26 November 2026
  const today = new Date('2026-11-26T12:00:00')

  it('counts weeks in a row with training, this one included', () => {
    expect(weekStreak(['2026-11-24', '2026-11-17', '2026-11-12', '2026-10-20'], today)).toBe(3)
  })

  it('does not break on a Monday before the first session of the week', () => {
    expect(weekStreak(['2026-11-19', '2026-11-10'], today)).toBe(2)
  })

  it('is zero after a week without training', () => {
    expect(weekStreak(['2026-11-10'], today)).toBe(0)
  })

  it('finds the Monday of a Sunday', () => {
    expect(mondayOf(new Date('2026-11-29T12:00:00'))).toBe('2026-11-23')
  })
})

describe('routinesByWeekday', () => {
  it('places each routine on its days', () => {
    const week = routinesByWeekday([{ nombre: 'Empuje', dia: 'Lunes y jueves' }, { nombre: 'Piernas', dia: 'Miércoles' }, { nombre: 'Libre', dia: null }])
    expect(week[0]).toEqual(['Empuje'])
    expect(week[2]).toEqual(['Piernas'])
    expect(week[3]).toEqual(['Empuje'])
    expect(week[6]).toEqual([])
  })
})

describe('weightChange', () => {
  it('compares the first and last weight', () => {
    expect(weightChange([{ kg: 80 }, { kg: 78.4 }, { kg: 77.2 }])).toBe(-2.8)
    expect(weightChange([{ kg: 80 }])).toBeNull()
  })
})

describe('signup', () => {
  it('reads decimals with comma or dot', () => {
    expect(parseDecimal('72,5')).toBe(72.5)
    expect(parseDecimal(' ')).toBeNull()
    expect(parseDecimal('70kg')).toBeNaN()
  })

  it('computes the age on the birthday', () => {
    expect(ageFrom('2000-11-26', new Date('2026-11-26T12:00:00'))).toBe(26)
    expect(ageFrom('2000-11-27', new Date('2026-11-26T12:00:00'))).toBe(25)
  })

  it('asks for every required field', () => {
    const errors = validateSignup(EMPTY_SIGNUP, new Date('2026-11-26T12:00:00'))
    expect(Object.keys(errors).sort()).toEqual(['altura', 'apellido', 'nacimiento', 'nombre', 'password', 'peso'])
  })

  it('accepts a complete sign-up', () => {
    const ok = { ...EMPTY_SIGNUP, nombre: 'Beto', apellido: 'Paz', nacimiento: '1995-05-01', peso: '72,5', altura: '170', password: '12345678', confirm: '12345678' }
    expect(validateSignup(ok, new Date('2026-11-26T12:00:00'))).toEqual({})
  })
})
