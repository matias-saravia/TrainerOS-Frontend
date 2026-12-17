import { describe, expect, it } from 'vitest'
import router from '../app/router.tsx?raw'
import sql from '../../supabase/migrations/00022_trainer_pages.sql?raw'
import { RESERVED_SLUGS, isTrainerSlug } from './constants'

// Every file under a folder of public/ (not loaded: only the paths are read)
const publicFiles = Object.keys(import.meta.glob('../../public/*/**'))

describe('RESERVED_SLUGS', () => {
  it('covers every fixed top-level route', () => {
    const firstSegments = [...router.matchAll(/path: '\/([a-z0-9-]+)/g)].map(m => m[1])
    expect(firstSegments.length).toBeGreaterThan(5)
    for (const segment of firstSegments) expect(RESERVED_SLUGS).toContain(segment)
  })

  it('covers every folder of public/', () => {
    const folders = [...new Set(publicFiles.map(f => f.split('/')[3]))]
    expect(folders).toContain('manual')
    for (const folder of folders) expect(RESERVED_SLUGS).toContain(folder)
  })

  it('matches the list in the migration', () => {
    const body = sql.slice(sql.indexOf('SELECT ARRAY['), sql.indexOf(']::TEXT[]'))
    const inSql = [...body.matchAll(/'([a-z0-9-]+)'/g)].map(m => m[1]).sort()
    expect(inSql).toEqual([...RESERVED_SLUGS].sort())
  })
})

describe('isTrainerSlug', () => {
  it('accepts trainer links', () => {
    expect(isTrainerSlug('juan-perez')).toBe(true)
    expect(isTrainerSlug('Juan-Perez')).toBe(true)
    expect(isTrainerSlug('maria-2')).toBe(true)
  })
  it('rejects routes and malformed text', () => {
    expect(isTrainerSlug('login')).toBe(false)
    expect(isTrainerSlug('admin')).toBe(false)
    expect(isTrainerSlug('juan--perez')).toBe(false)
    expect(isTrainerSlug('favicon.svg')).toBe(false)
    expect(isTrainerSlug('')).toBe(false)
  })
})
