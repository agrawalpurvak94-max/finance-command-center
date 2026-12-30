import type { SupabaseClient } from '@supabase/supabase-js'
import type { StatementTransactionRow } from '@/domain/StatementTransaction'
import type {
  RawMerchantMemoryEntry,
  StatementAnalyticsRepository,
} from '@/repositories/statement-analytics.repository'
import {
  mapRow,
  type StatementTransactionDbRow,
} from '@/repositories/supabase-statement-transaction.repository'
import { fetchAllRows } from '@/lib/supabasePaging'

/**
 * Statement Analytics' data access — reads `public.statement_transactions`
 * (via the same row-mapping `supabase-statement-transaction.repository.ts`
 * uses, imported not duplicated) and `public.merchant_memory` for name
 * resolution. Never touches `public.transactions`.
 */

type MerchantMemoryDbRow = {
  id: string
  normalized_merchant: string
  display_name: string | null
}

export class SupabaseStatementAnalyticsRepository implements StatementAnalyticsRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  async listAllTransactions(statementIds?: readonly string[]): Promise<StatementTransactionRow[]> {
    // Paged: Supabase caps a single response at 1000 rows, so an unpaged read
    // silently dropped every transaction older than the newest 1000.
    const rows = await fetchAllRows<StatementTransactionDbRow>((from, to) => {
      let query = this.client.from('statement_transactions').select('*')
      if (statementIds && statementIds.length > 0) query = query.in('statement_id', statementIds)
      // `id` is a REQUIRED tiebreaker, not a nicety. Ordering by
      // transaction_date alone is not a total order: 597 of 635 distinct
      // dates carry ties and one date holds 23 rows. Postgres may then
      // return rows in a different order per page request, so a row can
      // appear on two pages while another is never returned at all --
      // silent, undetectable loss in a financial ledger. Any paged query
      // must order by something unique.
      return query
        .order('transaction_date', { ascending: false })
        .order('id', { ascending: true })
        .range(from, to)
    }, 'statement transactions')

    return rows.map((row) => mapRow(row))
  }

  async listMerchantMemory(): Promise<RawMerchantMemoryEntry[]> {
    const data = await fetchAllRows<MerchantMemoryDbRow>(
      (from, to) =>
        this.client
          .from('merchant_memory')
          .select('id, normalized_merchant, display_name')
          .range(from, to),
      'merchant memory',
    )

    return data.map((row) => {
      const r = row
      return {
        id: r.id,
        normalizedMerchant: r.normalized_merchant,
        displayName: r.display_name ?? r.normalized_merchant,
      }
    })
  }
}
