/**
 * Pages through a PostgREST query so a "fetch everything" read is not
 * silently truncated.
 *
 * Supabase enforces a hard server-side cap of 1000 rows per request
 * (`db-max-rows`). A query without `.range()` returns the first 1000 rows
 * with no error, and asking for a larger range does NOT raise the cap —
 * verified against this project: `Range: 0-9999` still answered
 * `Content-Range: 0-999/*`. Any caller that needs the full table must
 * therefore page explicitly.
 *
 * @param fetchPage Runs one page, given an inclusive row range.
 * @returns Every row, in the order the underlying query produced them.
 */
export const SUPABASE_MAX_ROWS = 1000

export async function fetchAllRows<T>(
  fetchPage: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  label: string,
): Promise<T[]> {
  const all: T[] = []

  for (let from = 0; ; from += SUPABASE_MAX_ROWS) {
    const { data, error } = await fetchPage(from, from + SUPABASE_MAX_ROWS - 1)
    if (error) throw new Error(`Failed to load ${label}: ${error.message}`)

    const page = data ?? []
    all.push(...page)

    // A short page means the end of the result set.
    if (page.length < SUPABASE_MAX_ROWS) return all
  }
}
