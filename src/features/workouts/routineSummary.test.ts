import { describe, expect, it } from 'vitest'
import { isRoutineSummary, routineSummary } from './routineSummary'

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
})
