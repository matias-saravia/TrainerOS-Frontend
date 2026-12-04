import { describe, expect, it, vi } from 'vitest'
import { fetchAllPages } from './pages'

const ROWS = Array.from({ length: 1150 }, (_, i) => i)

/** A fake API that returns at most `cap` rows per request, like PostgREST's max_rows */
const api = (cap: number, withCount = true) =>
  vi.fn(async (from: number, to: number) => ({
    data: ROWS.slice(from, Math.min(to + 1, from + cap)),
    count: withCount ? ROWS.length : null,
  }))

describe('fetchAllPages', () => {
  it('reads every row in pages of the requested size', async () => {
    const page = api(1000)
    expect(await fetchAllPages(page, 1000)).toEqual(ROWS)
    expect(page).toHaveBeenCalledTimes(2)
  })

  it('skips nothing when the server caps pages below the requested size', async () => {
    const page = api(500)
    expect(await fetchAllPages(page, 1000)).toEqual(ROWS)
    expect(page.mock.calls.map(([from]) => from)).toEqual([0, 500, 1000])
  })

  it('stops on an empty page when the server reports no total', async () => {
    const page = api(1000, false)
    expect(await fetchAllPages(page, 1000)).toEqual(ROWS)
    expect(page).toHaveBeenCalledTimes(3)
  })

  it('returns nothing for an empty table', async () => {
    expect(await fetchAllPages(async () => ({ data: [], count: 0 }), 1000)).toEqual([])
  })
})
