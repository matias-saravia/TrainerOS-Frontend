export interface Page<T> {
  data: T[] | null
  /** Total rows the query matches, when the server reports it */
  count: number | null
}

/**
 * Every row of a query the API serves in capped pages. Each page starts where
 * the rows so far end, so a server cap below `size` skips nothing. It stops at
 * the reported total, or at the first empty page when there is no total.
 */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<Page<T>>,
  size: number,
): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const { data, count } = await fetchPage(rows.length, rows.length + size - 1)
    const page = data ?? []
    rows.push(...page)
    if (page.length === 0 || (count != null && rows.length >= count)) return rows
  }
}
