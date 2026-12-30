import type {
  CardPaymentCreateInput,
  CardPaymentRecord,
  StatementPaymentTotal,
} from '@/domain/CardPayment'

/**
 * `public.card_payments` access — the owner's manually recorded credit-card
 * payments. See `domain/CardPayment.ts` for why outstanding is derived from
 * these rows rather than stored on the statement.
 */
export interface CardPaymentRepository {
  /**
   * Payment rollup for every statement that has one. Returns totals for ALL
   * statements rather than taking an id list, because the caller
   * (Account Intelligence) needs the whole portfolio at once and this table
   * holds a handful of rows per month for a single owner — one request beats
   * an id-filtered request that has to be rebuilt every time the tile list
   * changes.
   */
  listStatementTotals(): Promise<StatementPaymentTotal[]>
  /** Every payment attributed to one statement, newest first — the drawer's history list. */
  listByStatement(statementId: string): Promise<CardPaymentRecord[]>
  create(input: CardPaymentCreateInput): Promise<CardPaymentRecord>
  /** Removes a mis-entered payment. Without this a typo would permanently understate a real obligation with no way back from the UI. */
  delete(id: string): Promise<void>
}
