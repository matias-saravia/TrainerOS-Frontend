import { describe, expect, it } from 'vitest'
import { fold, matchesSearch } from './search'

const press = { nombre: 'Press de banca con mancuernas', grupo_muscular: 'Pecho' }
const curl = { nombre: 'Curl de bíceps con barra Z', grupo_muscular: 'Bíceps' }

describe('fold', () => {
  it('drops accents and case', () => {
    expect(fold('Glúteos ÁBDOMEN')).toBe('gluteos abdomen')
  })
})

describe('matchesSearch', () => {
  it('finds every word in any order', () => {
    expect(matchesSearch(press, 'mancuernas banca')).toBe(true)
    expect(matchesSearch(press, 'press barra')).toBe(false)
  })

  it('ignores accents on either side', () => {
    expect(matchesSearch(curl, 'biceps')).toBe(true)
    expect(matchesSearch(curl, 'BÍCEPS z')).toBe(true)
  })

  it('searches the muscle group too', () => {
    expect(matchesSearch(press, 'pecho')).toBe(true)
  })

  it('matches anything with an empty search', () => {
    expect(matchesSearch(press, '   ')).toBe(true)
  })
})
