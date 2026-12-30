import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  CardPaymentCreateInput,
  CardPaymentRecord,
  StatementPaymentTotal,
} from '@/domain/CardPayment'
import type { CardPaymentRepository } from '@/repositories/card-payment.repository'
import { getCurrentUserId } from '@/lib/supabaseAuth'

/**
 * `public.card_payments` (migration applied 2026-12-30). RLS is enabled with
 * a single policy per role pinned to the owner UUID, matching
 * `20261216_anon_access_no_login.sql` — this app runs as `anon` with no
 * sign-in, so every write must stamp `user_id` itself (see
 * `lib/supabaseAuth.ts`) or the policy's WITH CHECK rejects the row.
 */

type CardPaymentRow = {
  id: string
  account_id: string
  statement_id: string | null
  amount: number | string
  paid_on: string
  method: string | null
  note: string | null
  created_at: string
}

function mapRow(row: CardPaymentRow): CardPaymentRecord {
  return {
    id: row.id,
    accountId: row.account_id,
    statementId: row.statement_id,
    // `numeric(14,2)` arrives as a string from PostgREST whenever the driver
    // can't safely represent it as a JS number, so this is never assumed to
    // already be numeric.
    amount: Number(row.amount),
    paidOn: row.paid_on,
    method: row.method,
    note: row.note,
    createdAt: row.created_at,
  }
}

export class SupabaseCardPaymentRepository implements CardPaymentRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Aggregated here rather than in SQL because this table has no view yet and
   * this module may not add a migration. Only statement-linked rows are
   * aggregated: a payment with no `statement_id` cannot be attributed to a
   * cycle, so counting it would silently reduce an arbitrary statement's
   * outstanding figure.
   */
  async listStatementTotals(): Promise<StatementPaymentTotal[]> {
    const { data, error } = await this.client
      .from('card_payments')
      .select('statement_id, amount')
      .not('statement_id', 'is', null)
    if (error) throw new Error(`Failed to load card payment totals: ${error.message}`)

    const totals = new Map<string, { totalPaid: number; paymentCount: number }>()
    for (const row of (data ?? []) as Pick<CardPaymentRow, 'statement_id' | 'amount'>[]) {
      if (!row.statement_id) continue
      const current = totals.get(row.statement_id) ?? { totalPaid: 0, paymentCount: 0 }
      totals.set(row.statement_id, {
        totalPaid: current.totalPaid + Number(row.amount),
        paymentCount: current.paymentCount + 1,
      })
    }
    return [...totals].map(([statementId, t]) => ({ statementId, ...t }))
  }

  async listByStatement(statementId: string): Promise<CardPaymentRecord[]> {
    const { data, error } = await this.client
      .from('card_payments')
      .select('*')
      .eq('statement_id', statementId)
      .order('paid_on', { ascending: false })
      .order('created_at', { ascending: false })
    if (error)
      throw new Error(`Failed to load payments for statement ${statementId}: ${error.message}`)
    return ((data ?? []) as CardPaymentRow[]).map(mapRow)
  }

  async create(input: CardPaymentCreateInput): Promise<CardPaymentRecord> {
    const userId = await getCurrentUserId()
    const { data, error } = await this.client
      .from('card_payments')
      .insert({
        user_id: userId,
        account_id: input.accountId,
        statement_id: input.statementId,
        amount: input.amount,
        paid_on: input.paidOn,
        method: input.method,
        note: input.note,
      })
      .select('*')
      .single()

    if (error) throw new Error(`Failed to record card payment: ${error.message}`)
    return mapRow(data as CardPaymentRow)
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.client.from('card_payments').delete().eq('id', id)
    if (error) throw new Error(`Failed to delete card payment ${id}: ${error.message}`)
  }
}
