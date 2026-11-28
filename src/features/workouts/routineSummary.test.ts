import { describe, expect, it } from 'vitest'
import { isRoutineSummary, planSummary, routineSummary } from './routineSummary'

describe('routineSummary', () => {
  it('writes the count in singular or plural', () => {
    expect(routineSummary(1, 6)).toBe('1 ejercicio · 6 min est.')
    expect(routineSummary(3, 16)).toBe('3 ejercicios · 16 min est.')
  })

  it('tells a summary from words the trainer wrote', () => {
    expect(isRoutineSummary('5 ejercicios · 50 min est.')).toBe(true)
    expect(isRoutineSummary('1 ejercicio · 6 min est.')).toBe(true)
    expect(isRoutineSummary('Pecho, hombros y tríceps')).toBe(false)
    expect(isRoutineSummary(null)).toBe(false)
  })

  it('summarizes a weekly plan, and tells it apart too', () => {
    expect(planSummary(1, 4)).toBe('1 día · 4 ejercicios')
    expect(planSummary(3, 14)).toBe('3 días · 14 ejercicios')
    expect(isRoutineSummary('3 días · 14 ejercicios')).toBe(true)
  })
})
